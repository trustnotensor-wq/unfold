import { Failure, httpStatus } from '@/src/contracts'
import { cleanPage } from '@/src/fidelity'
import { acquire } from '@/src/retrieval'
import { renderWorksheet } from '@/src/recovery/grid'
import { gridUrl, sheetHost, sheetRequest } from '@/src/recovery/sheets'

type Options = {
  host: string
  revision: string
  retrieve?: typeof acquire
  log?: (entry: Record<string, unknown>) => void
}

const explanations = {
  invalid: 'Provide exactly one absolute HTTPS URL.',
  denied: 'Destination is outside the permitted origin.',
  unsupported: 'Unsupported document format.',
  incomplete: 'The primary document could not be verified.',
  capacity: 'All retrieval slots are occupied.',
  upstream: 'Source unavailable.',
  timeout: 'Retrieval deadline exceeded.'
}

export const createHandler = ({host,revision,retrieve=acquire,log=console.info}:Options) => {
  let active = 0
  return async (request:Request):Promise<Response> => {
    const {pathname,searchParams}=new URL(request.url)
    const headers = new Headers({
      'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff',
      'X-Unfold-Revision':revision,
      'Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'none'; sandbox; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    })
    if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}})
    if(pathname==='/health')return Response.json({status:'ok',revision},{headers})
    if(pathname!=='/fetch') return new Response(null,{status:404,headers})
    const traceId=crypto.randomUUID()
    headers.set('X-Unfold-Request-Id',traceId)
    const started=performance.now()
    const event:Record<string,unknown>={traceId,revision,retries:0,recoveries:0,method:'none'}
    let admitted=false
    try {
      const urls=searchParams.getAll('url')
      if(urls.length!==1 || !urls[0].trim() || searchParams.size!==1) throw new Failure('invalid')
      if(active>=4)throw new Failure('capacity')
      active++
      admitted=true
      const captured=await retrieve(urls[0],host,request.signal)
      event.method=captured.method
      event.acquisitionMs=captured.durationMs
      event.bytes=captured.bytes
      if (captured.requestedUrl!==urls[0]) throw new Failure('incomplete')
      let clean:string
      if (captured.method==='sheet-html') {
        const {gid,indexUrl}=sheetRequest(captured.requestedUrl)
        const {tab,finalUrl}=captured
        if (host!==sheetHost || (gid!==null && gid!==tab.gid) || finalUrl!==tab.url ||
            finalUrl!==gridUrl(indexUrl,tab.gid)) throw new Failure('incomplete')
        event.recoveries=1
        const result=renderWorksheet(captured.html,tab,started+30_000)
        event.rows=result.rows
        headers.set('X-Unfold-Rows',String(result.rows))
        headers.set('X-Robots-Tag','noindex, nofollow, nosnippet, noarchive')
        clean=result.html
      } else {
        // A redirected document can be a login page or another record.
        const requested=new URL(captured.requestedUrl)
        requested.hash=''
        if(host===sheetHost || captured.finalUrl!==requested.href)throw new Failure('incomplete')
        clean=cleanPage(captured)
      }
      const acceptsGzip=request.headers.get('accept-encoding')?.toLowerCase().split(',').some(item=>item.trim()==='gzip')
      const body=captured.method==='sheet-html' && clean.length>=4096 && acceptsGzip
        ? Bun.gzipSync(clean,{level:4}) : clean
      if(request.signal.aborted || performance.now()-started>30_000)throw new Failure('timeout')
      if(captured.method==='sheet-html') headers.set('Vary','Accept-Encoding')
      if(typeof body!=='string') headers.set('Content-Encoding','gzip')
      headers.set('Content-Type','text/html; charset=utf-8')
      headers.set('X-Unfold-Method',captured.method)
      headers.set('X-Unfold-Recoveries',String(event.recoveries))
      headers.set('X-Unfold-Retries','0')
      event.verdict='accepted'
      return new Response(body,{headers})
    }catch(error){
      const reason=error instanceof Failure?error.reason:'upstream'
      event.verdict=reason
      return Response.json({reason,message:explanations[reason],traceId},{status:httpStatus[reason],headers})
    }finally{
      if(admitted)active--
      log({...event,elapsedMs:Math.round(performance.now()-started)})
    }
  }
}

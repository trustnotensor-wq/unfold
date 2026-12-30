import { Failure, httpStatus } from '@/src/contracts'
import { cleanPage } from '@/src/fidelity'
import { acquire } from '@/src/retrieval'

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
    const event:Record<string,unknown>={traceId,revision,retries:0,method:'direct'}
    let admitted=false
    try {
      const urls=searchParams.getAll('url')
      if(urls.length!==1 || !urls[0].trim() || searchParams.size!==1) throw new Failure('invalid')
      if(active>=4)throw new Failure('capacity')
      active++
      admitted=true
      const captured=await retrieve(urls[0],host,request.signal)
      event.acquisitionMs=captured.durationMs
      event.bytes=captured.bytes
      // A redirected document can be a login page or another record.
      const requested=new URL(captured.requestedUrl)
      requested.hash=''
      if(captured.finalUrl!==requested.href)throw new Failure('incomplete')
      const clean=cleanPage(captured)
      if(performance.now()-started>30_000)throw new Failure('timeout')
      headers.set('Content-Type','text/html; charset=utf-8')
      headers.set('X-Unfold-Method',captured.method)
      headers.set('X-Unfold-Retries','0')
      event.verdict='accepted'
      return new Response(clean,{headers})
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

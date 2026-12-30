import {expect, mock, test} from 'bun:test'
import {Readable} from 'node:stream'
import {createAcquirer} from '@/src/retrieval'

const host='docs.google.com'
const base='https://docs.google.com/spreadsheets/d/long_book_identifier_for_test'
const requested=base+'/edit?gid=31'
const catalog=base+'/htmlview'
const grid=catalog+'/sheet?headers=true&gid=31'
const index='<html><head><meta property="og:url" content="'+catalog+'"></head><body>'+
  '<span id="doc-title"><span class="name">Test</span></span><script>'+
  'items.push({name: "News", pageUrl: "'+grid+'", gid: "31",initialSheet: ("31" == gid)});</script></body></html>'
const reply=(html:string,headers={},statusCode=200)=>Object.assign(Readable.from([Buffer.from(html)]),{
  headers:{'content-type':'text/html',...headers}, statusCode, complete:true
})
const signal=new AbortController().signal

test('006.3–5 · derive two pinned public GETs, pace them, retain provenance and account for both responses',async()=>{
  const calls:number[]=[]
  const dns=mock(async()=>['93.184.216.34'])
  const request=mock(async(url:URL)=>{
    calls.push(performance.now())
    return reply(url.href===catalog?index:'<table>Example</table>')
  })
  const result=await createAcquirer(dns,request)(requested,host,signal)
  expect(result).toMatchObject({requestedUrl:requested,finalUrl:grid,tab:{gid:'31',name:'News'},method:'sheet-html',
    bytes:Buffer.byteLength(index+'<table>Example</table>')})
  expect(request.mock.calls.map(([url])=>url.href)).toEqual([catalog,grid])
  expect(dns).toHaveBeenCalledTimes(2)
  expect(calls[1]-calls[0]).toBeGreaterThanOrEqual(1000)
})

test('006.3 · reject ambiguous links and access redirects before following anything',async()=>{
  const request=mock(async()=>reply('',{location:'https://accounts.google.com/'},302))
  const run=createAcquirer(async()=>['93.184.216.34'],request)
  await expect(run(requested+'#gid=12',host,signal)).rejects.toThrow('denied')
  await expect(run('https://docs.google.com/document/d/x',host,signal)).rejects.toThrow('denied')
  expect(request).not.toHaveBeenCalled()
  await expect(run(requested,host,signal)).rejects.toThrow('denied')
  expect(request).toHaveBeenCalledTimes(1)
})

test('006.5 · stop on a changed address, an expired second hop or cumulative input overflow',async()=>{
  const dns=mock(async()=>['93.184.216.34'])
  const request=mock(async(url:URL)=>url.href===catalog?reply(index):reply('x',{'content-length':String(12*1024*1024)}))
  let n=0
  await expect(createAcquirer(async()=>++n===1?dns():['127.0.0.1'],request)(requested,host,signal)).rejects.toThrow('denied')
  await expect(createAcquirer(dns,request)(requested,host,AbortSignal.timeout(25))).rejects.toThrow('timeout')
  expect(request).toHaveBeenCalledTimes(2)
  await expect(createAcquirer(dns,request)(requested,host,signal)).rejects.toThrow('incomplete')
})

import {expect,test} from 'bun:test'
import {createAcquirer} from '@/src/retrieval'
import {createHandler} from '@/src/http/handler'

// Controlled wire response through the same acquisition + fidelity + HTTP boundaries.
const serve=(body:string,location?:string)=>{
  const retrieve=createAcquirer(async()=>['93.184.216.34'],async url=>({
    statusCode:location&&url.pathname==='/report'?302:200,complete:true,
    headers:{'content-type':'text/html',location},
    destroy:()=>{},
    async *[Symbol.asyncIterator](){yield Buffer.from(body)}
  }))
  return createHandler({host:'filings.example',revision:'integration',retrieve,log:()=>{}})
}
const request=(path:string)=>new Request('http://localhost/fetch?url='+encodeURIComponent('https://filings.example/'+path))
test('T-007 / SPEC-006 a missing embedded page or unrelated redirect is not a clean report',async()=>{
 const empty=serve('<html><body><main><iframe src="/record"></iframe></main></body></html>')
 expect((await empty(request('report'))).status).toBe(422)
 const redirected=serve('<main><p>Different record</p></main>','/other')
 expect((await redirected(request('report'))).status).toBe(422)
})
test('T-012 fresh records on the same host and no executable markup',async()=>{
 for(const name of ['First half','Annual']){
  const source='<main><h1>'+name+'</h1><table><tr><td>£24.5</td></tr></table><p>Final note</p><script>secret</script></main>'
  const response=await serve(source)(request(encodeURIComponent(name)))
  expect(response.status).toBe(200)
  const html=await response.text()
  expect(html).toContain(name)
  expect(html).toContain('£24.5')
  expect(html).toContain('Final note')
  expect(html).not.toContain('secret')
 }
})

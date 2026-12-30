import { expect, test } from 'bun:test'
import { createHandler } from '@/src/http/handler'
import { Failure,type Capture } from '@/src/contracts'

const capture:Capture={requestedUrl:'https://reports.example/q1?a=2&b=1',finalUrl:'https://reports.example/q1?a=2&b=1',html:'<html><body><main><h1>First quarter</h1><p>Revenue €242 million.</p><script>window.bad()</script></main></body></html>',method:'direct',durationMs:12,bytes:125,contentType:'text/html'}
const request=()=>new Request('https://service.example/fetch?url='+encodeURIComponent(capture.requestedUrl))
const options={host:'reports.example',revision:'test-v1',log:()=>{}}
test('T-012, T-014, T-015 health, exact query, trace isolation, fresh and inert output',async()=>{
 let count=0
 const serve=createHandler({...options,retrieve:async url=>{
   expect(url).toBe(capture.requestedUrl)
   count++
   return capture
 }})
 expect(await (await serve(new Request('https://service.example/health'))).json()).toMatchObject({revision:'test-v1'})
 const first=await serve(request()),second=await serve(request())
 expect(count).toBe(2)
 expect(first.headers.get('x-unfold-request-id')).not.toBe(second.headers.get('x-unfold-request-id'))
 expect(first.headers.get('content-security-policy')).toContain("default-src 'none'")
 expect(first.headers.get('cache-control')).toBe('no-store')
 expect(await first.text()).toContain('Revenue €242')
 expect(await second.text()).not.toContain('window.bad()')
})
test('T-005, T-006, T-007 errors have safe categories and HTTP codes',async()=>{
 for(const [reason,status] of [['invalid',400],['denied',403],['unsupported',415],['incomplete',422],['capacity',429],['upstream',502],['timeout',504]] as const){
   const serve=createHandler({...options,retrieve:async ()=>{throw new Failure(reason)}})
   const result=await serve(request())
   expect(result.status).toBe(status)
   expect(await result.json()).toMatchObject({reason})
 }
 const serve=createHandler({...options,retrieve:async()=>{throw Error('secret')}})
 expect((await serve(new Request('https://service.example/fetch?url=a&url=b'))).status).toBe(400)
 expect((await serve(new Request('https://service.example/fetch'))).status).toBe(400)
 expect(await (await serve(request())).text()).not.toContain('secret')
})
test('four concurrent acquisitions only, release slots after completion',async()=>{
 const gate=Promise.withResolvers<Capture>()
 const serve=createHandler({...options,retrieve:()=>gate.promise})
 const ongoing=Array.from({length:4},()=>serve(request()))
 expect((await serve(request())).status).toBe(429)
 gate.resolve(capture)
 await Promise.all(ongoing)
 expect((await serve(request())).status).toBe(200)
})

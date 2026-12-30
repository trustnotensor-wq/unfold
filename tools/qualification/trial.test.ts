import { expect, test } from 'bun:test'
import type { AxiosAdapter } from 'axios'
import {qualify} from '@/tools/qualification/trial'
import type {Candidate,Result} from '@/tools/qualification/rules'

const page:Candidate={url:'https://public.example/news',reference:'https://public.example/catalog',facts:['Annual report','44.5','Final note'],frames:true,permission:'open'}
test('T-004 stop without credentials, never persist API keys, retain every trial including quota errors',async()=>{
  const adapter:AxiosAdapter=async config=>({
    config,status:200,statusText:'ok',headers:{'x-request-id':crypto.randomUUID()},
    data:{finalUrl:page.url,statusCode:200,data:'<html><body>Annual report</body></html>'}
  })
  const rows:Result[]=[]
  const save = async (r:Result)=>{rows.push(r)}
  await qualify(page,save,'',adapter)
  expect(rows).toHaveLength(2)
  rows.length=0
  await qualify(page,save,'private-value',adapter)
  expect(rows).toHaveLength(5)
  expect(JSON.stringify(rows)).not.toContain('private-value')
  rows.length=0
  await qualify(page,save,'',async config=>({...await adapter(config),status:429}))
  expect(rows.map(r=>r.status)).toEqual([429])
})

test('deny pages are inconclusive on the first trial even with HTTP 200', async () => {
  for (const data of [
    '<html><head><title>Accounts | Login required</title></head><body>Missing</body></html>',
    '<h1>Access denied</h1><p>You need a valid account to view this page.</p>',
    '<p>Please sign in to see this record.</p>',
    '<h1>Members</h1><form><input type="password"></form>',
  ]) {
    const rows:Result[]=[]
    const verdict=await qualify(page,async row=>{rows.push(row)},'fixture',async config=>({
      config,status:200,statusText:'OK',headers:{'x-request-id':crypto.randomUUID()},
      data:{ finalUrl:page.url,statusCode:200,data },
    }))
    expect(verdict.state).toBe('inconclusive')
    expect(rows.map(r=>r.denied)).toEqual([true])
  }
})

test('preserve upstream error distinctions and request IDs without storing the upstream payload',async()=>{
 const results:Result[]=[]
 const verdict=await qualify(page,async row=>{results.push(row)},'secret',async config=>({
   config,status:502,statusText:'Bad Gateway',headers:{'x-request-id':'upstream-01'},
   data:{statusCode:429,errorType:'OriginRateLimitedError',message:'do not store this'}
 }))
 expect(verdict.state).toBe('inconclusive')
 expect(results[0]).toMatchObject({id:'upstream-01',status:502,origin:429,errorType:'OriginRateLimitedError'})
 expect(JSON.stringify(results)).not.toContain('do not store')
})

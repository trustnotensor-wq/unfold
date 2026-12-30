import {expect,test} from 'bun:test'
import {mkdtemp,rm,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {type Manifest,runBenchmark,type Trial} from '@/tools/benchmark'
import {stages,type Candidate} from '@/tools/qualification/rules'
import {packageEvidence} from '@/tools/benchmark/submission'
import type {AxiosAdapter} from 'axios'

const page:Candidate={url:'https://press.example/2023',facts:['Year 2023','Issued in May','Closing remarks'],reference:'https://press.example/index',permission:'fixture',frames:false}
const manifest:Manifest={endpoint:'https://unfold.example',target:page.url,revision:'v1',
 pages:Array.from({length:10},(_,i)=>({url:'https://press.example/'+(2010+i),facts:['Year '+(2010+i),'Issued in May','Closing remarks']}))}
const attempts=stages(page).map((settings,i)=>({settings,at:new Date().toISOString(),id:'string-0'+i,status:200,origin:200,finalUrl:page.url,bytes:200,ms:31,missing:['Closing remarks'],denied:false}))
const adapter:AxiosAdapter=async config=>({
  config,status:200,statusText:'OK',headers:{'x-unfold-method':'direct','x-unfold-request-id':crypto.randomUUID(),'x-unfold-revision':'v1','x-unfold-retries':'0','content-type':'text/html'},
  data:'<html><body><h1>Year '+decodeURIComponent(config.url!).slice(-4)+'</h1><p>Issued in May</p><p>Closing remarks</p></body></html>'
})
test('T-016/017 submit only if baseline, remote record and frozen holdouts agree',async()=>{
 const rows:Trial[]=[]
 await runBenchmark(manifest,async t=>{rows.push(t)},adapter)
 const root=await mkdtemp(tmpdir()+'/unfold-')
 try{
  for(const invalid of [{rows:rows.slice(1)},{manifest:{...manifest,target:'https://press.example/other'}},{attempts:attempts.slice(1)}])
    await expect(packageEvidence({page,attempts,manifest,rows,...invalid},root,adapter)).rejects.toThrow()
  await expect(packageEvidence({page,attempts,manifest,rows},root,async c=>({...await adapter(c),status:422}))).rejects.toThrow()
  expect(await readdir(root)).toHaveLength(0)
  const dir=await packageEvidence({page,attempts,manifest,rows},root,adapter)
  const form=await Bun.file(dir+'/application.md').text()
  expect(form).toContain('string-03')
  expect(form).toContain(encodeURIComponent(page.url))
  expect(await readdir(dir)).toHaveLength(8)
 }finally{await rm(root,{recursive:true})}
})

import {expect,test} from 'bun:test'
import {evaluate,runBenchmark,validateManifest,type Manifest,type Trial} from '@/tools/benchmark'
import {gridDigest} from '@/tools/benchmark/verify-grid'
import {mkdtemp,readdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import type {AxiosAdapter} from 'axios'
import {packageEvidence} from '@/tools/benchmark/submission'
import {stages,type Candidate} from '@/tools/qualification/rules'

const link=(id:string)=>'https://docs.google.com/spreadsheets/d/example_book_identifier_'+id+'/edit?gid=9'
const table=(index:number,detail='unsampled')=>'<html><body><h1>Report '+index+'</h1><table><tbody><tr><th>1</th><td>12-May-2019</td><td>'+detail+'</td><td>Final entry</td></tr></tbody></table></body></html>'
const manifest:Manifest={
  endpoint:'https://example.org',revision:'sheets-test',target:link('base'),
  targetGrid:await gridDigest(new Response(table(-1)),false),
  pages:await Promise.all(Array.from({length:10},async(_,i)=>({
    url:link(String(i)),permission:'test data',reference:link(String(i)).replace('/edit?', '/htmlview/sheet?headers=true&'),
    facts:['Report '+i,'12-May-2019','Final entry'],grid:await gridDigest(new Response(table(i)),false)
  })))
}

test('008.3 · reject reused workbooks, wrong source tabs and missing reference digests',()=>{
  expect(()=>validateManifest(manifest)).not.toThrow()
  const [first,...rest]=manifest.pages
  for(const change of [{url:link('base').replace('gid=9','gid=3')},{grid:undefined},{reference:first.reference?.replace('gid=9','gid=3')},{permission:''}])
    expect(()=>validateManifest({...manifest,pages:[{...first,...change},...rest]})).toThrow()
  expect(()=>validateManifest({...manifest,targetGrid:undefined})).toThrow()
})

test('008.3 · corruption outside the sampled facts still fails the run and promotion',async()=>{
  const rows:Trial[]=[]
  await runBenchmark(manifest,async r=>{rows.push(r)},async config=>({
    config,status:200,statusText:'OK',
    data:table(rows.length%10,rows.length===0?'incorrect':'unsampled'),
    headers:{'content-type':'text/html','x-unfold-method':'sheet-html','x-unfold-retries':'0','x-unfold-rows':'1',
      'x-unfold-recoveries':'1','x-unfold-request-id':crypto.randomUUID(),'x-unfold-revision':'sheets-test'}
  }))
  expect(rows[0].failure).toBe('grid-mismatch')
  expect(evaluate(manifest,rows).successes).toBe(19)
  rows[0].failure=null
  expect(evaluate(manifest,rows).passed).toBe(false)
  rows[0]={...rows[10],sample:1,traceId:crypto.randomUUID()}
  expect(evaluate(manifest,rows).passed).toBe(true)
})

test('010 · keep the response-only control separate and bind the draft to the exact public tab',async()=>{
  const page:Candidate={url:manifest.target,reference:manifest.target.replace('/edit?', '/htmlview/sheet?headers=true&'),
    permission:'test archive',frames:true,facts:['Report -1','12-May-2019','Final entry'],worksheet:{rows:1}}
  const attempts=stages(page).map((settings,i)=>({
    settings,at:new Date().toISOString(),id:'request-id-'+i,status:200,origin:200,bytes:125,ms:40,
    missing:page.facts,denied:false,finalUrl:page.url,worksheet:{
      canvas:i===5?0:1,htmlRows:i===5?0:4,raw:i===5?['Final entry']:[],network:[],
      stream:i===5?'returned' as const:'unavailable' as const,responseOnly:i===5,xhrTruncated:false
    }
  }))
  const rows:Trial[]=[]
  const adapter:AxiosAdapter=async config=>({
    config,status:200,statusText:'OK',data:table(manifest.pages.findIndex(p=>p.url===new URL(config.url!).searchParams.get('url'))),
    headers:{'content-type':'text/html','x-unfold-method':'sheet-html','x-unfold-retries':'0','x-unfold-rows':'1',
      'x-unfold-recoveries':'1','x-unfold-request-id':crypto.randomUUID(),'x-unfold-revision':manifest.revision}
  })
  await runBenchmark(manifest,async r=>{rows.push(r)},adapter)
  const root=await mkdtemp(tmpdir()+'/unfold-sheet-')
  try{
    for(const patch of [{reference:page.reference+'0'},{permission:''},{worksheet:{rows:7}},{worksheet:undefined}])
      await expect(packageEvidence({page:{...page,...patch},attempts,manifest,rows},root,adapter)).rejects.toThrow()
    expect(await readdir(root)).toHaveLength(0)
    const reused={input:{...manifest,revision:'older'},rows}
    await expect(packageEvidence({page,attempts,manifest,rows,previous:reused},root,adapter)).rejects.toThrow()
    const input={...manifest,revision:'older',pages:manifest.pages.map(p=>({
      ...p,url:p.url.replace('identifier','old_identifier'),reference:p.reference?.replace('identifier','old_identifier')
    }))}
    const previous={input,rows:rows.map((r,i)=>({...r,revision:input.revision,url:input.pages[i%10].url,
      runId:'earlier',traceId:crypto.randomUUID(),failure:i%10===9?'http-422':null}))}
    const dir=await packageEvidence({page,attempts,manifest,rows,previous},root,adapter)
    expect(await readdir(dir)).toHaveLength(8)
    const approach=await Bun.file(dir+'/approach.md').text()
    expect(approach).toContain('1 of 3')
    expect(approach).toContain('waitForResponse')
    expect(approach.length).toBeLessThanOrEqual(4000)
    expect(await Bun.file(dir+'/application.md').text()).toContain('request-id-6')
    expect(await Bun.file(dir+'/before-after.md').text()).toContain('request-id-5')
    expect(await Bun.file(dir+'/benchmark-summary.md').text()).toContain('20/20')
    expect(await Bun.file(dir+'/benchmark-summary.md').text()).toContain('18/20')
    expect((await Bun.file(dir+'/benchmark-results.json').json()).previous.report.failures['http-422']).toBe(2)
    expect(await Bun.file(dir+'/reproduction.md').text()).toContain('verify-grid.ts')
  }finally{await rm(root,{recursive:true})}
})

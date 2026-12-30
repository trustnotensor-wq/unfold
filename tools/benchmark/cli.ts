import {openRun, readRun} from '@/tools/evidence/store'
import {type Manifest,type Trial, runBenchmark, evaluate, validateManifest} from '@/tools/benchmark'
import type {Candidate, Result} from '@/tools/qualification/rules'
import {packageEvidence} from '@/tools/benchmark/submission'

const [command,id,qualification,earlier]=Bun.argv.slice(2)

const main=async()=>{
  if(command==='benchmark'){
    const manifest:Manifest=await Bun.file(id).json()
    validateManifest(manifest)
    const run=await openRun('benchmark',manifest)
    console.log('Benchmark',run.id)
    await runBenchmark(manifest,run.add)
    const {input,rows}=await readRun<Manifest,Trial>('benchmark',run.id)
    console.log(evaluate(input,rows))
    return
  }
  const {input:manifest,rows}=await readRun<Manifest,Trial>('benchmark',id)
  if(command==='submit-draft'){
    const {input:page,rows:attempts}=await readRun<Candidate,Result>('qualification',qualification)
    const previous=earlier ? await readRun<Manifest,Trial>('benchmark',earlier) : undefined
    console.log('Private draft',await packageEvidence({page,attempts,manifest,rows,previous}))
    return
  }
  if(!['promote','report'].includes(command)) throw Error('Unknown benchmark command')
  const report=evaluate(manifest,rows)
  console.log(JSON.stringify(report,null,2))
  if(command==='promote' && !report.passed)process.exitCode=1
}

await main().catch(error=>{
  console.error(error instanceof Error?error.message:'Invalid benchmark invocation')
  process.exitCode=1
})

import {openRun,readRun} from '@/tools/evidence/store'
import {candidates} from '@/tools/qualification/registry'
import {type Candidate,type Result,decide} from '@/tools/qualification/rules'
import {qualify} from '@/tools/qualification/trial'
import {readdir} from 'node:fs/promises'

const [action,arg]=Bun.argv.slice(2)
const load=(id:string)=>readRun<Candidate,Result>('qualification',id)

if(action==='qualify' && Object.hasOwn(candidates,arg)){
  const page=candidates[arg]
  const run=await openRun('qualification',page)
  console.log('Run',run.id)
  console.log(await qualify(page,run.add))
}else if(action==='inspect'||action==='compare'){
  const {input,rows}=await load(arg)
  console.log(JSON.stringify(action==='inspect'?{input,rows}:{url:input.url,verdict:decide(input,rows),trials:rows.map(r=>({id:r.id,status:r.status,origin:r.origin,missing:r.missing}))},null,2))
}else if(action==='candidates'){
  const files=await readdir('artifacts/qualification').catch((e)=>{if(e.code==='ENOENT')return [];throw e})
  for(const [name,page] of Object.entries(candidates)){
    console.log(name,page.url)
    for(const file of files.filter(f=>f.endsWith('.jsonl'))){
      const id=file.slice(0,-6)
      const {input,rows}=await load(id)
      if(input.url===page.url)console.log(id,decide(input,rows).state)
    }
  }
}else{
  console.error('Use qualify <'+Object.keys(candidates).join('|')+'>, candidates, inspect <run-id> or compare <run-id>')
  process.exitCode=2
}

import {mkdir,writeFile,appendFile,readFile} from 'node:fs/promises'
import {join} from 'node:path'

type Group='qualification'|'benchmark'
export const openRun=async(group:Group,input:unknown,root='artifacts')=>{
  const id=crypto.randomUUID()
  const dir=join(root,group)
  await mkdir(dir,{recursive:true,mode:0o700})
  const path=join(dir,id+'.jsonl')
  await writeFile(path,JSON.stringify({version:1,id,group,input})+'\n',{flag:'wx',mode:0o600})
  return {id,add:async (row:unknown)=>appendFile(path,JSON.stringify(row)+'\n')}
}

export const readRun=async<I,R>(group:Group,id:string,root='artifacts')=>{
  if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Expected a local run ID')
  const file=await readFile(join(root,group,id+'.jsonl'),'utf8')
  const [header,...rows]=file.trimEnd().split('\n').map(line=>JSON.parse(line))
  if(header.version!==1||id!==header.id||group!==header.group)throw Error('Incorrect evidence header')
  return {input:header.input as I,rows:rows as R[]}
}

import {expect,test} from 'bun:test'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {openRun,readRun} from '@/tools/evidence/store'

test('T-016 trial identity and append order survive replay, no path traversal',async()=>{
 const root=await mkdtemp(tmpdir()+'/unfold-')
 try{
  const run=await openRun('qualification',{url:'https://www.gov.uk/vat-rates'},root)
  await run.add({id:'first'})
  await run.add({id:'repeat'})
  expect((await readRun('qualification',run.id,root)).rows).toEqual([{id:'first'},{id:'repeat'}])
  await expect(readRun('qualification','../oops',root)).rejects.toThrow()
 }finally{await rm(root,{recursive:true})}
})

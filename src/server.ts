import {createHandler} from '@/src/http/handler'
import {sheetHost} from '@/src/recovery/sheets'

const production=process.env.NODE_ENV==='production'
const host=process.env.UNFOLD_HOST || (production?'':sheetHost)
const revision=process.env.UNFOLD_REVISION || (production?'':'local')
if(!host || !revision) throw Error('Configure UNFOLD_HOST and UNFOLD_REVISION')
export const options={
  hostname:production?'0.0.0.0':'127.0.0.1',
  port:Number(process.env.PORT || 3000),
  idleTimeout:40,
  maxRequestBodySize:1024,
  fetch:createHandler({host,revision,log:entry=>console.info(JSON.stringify(entry))})
}
if(import.meta.main){
  const server=Bun.serve(options)
  console.info('Unfold listening at',server.url.href,'for',host)
}

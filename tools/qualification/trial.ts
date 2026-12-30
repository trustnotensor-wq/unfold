import axios, {type AxiosAdapter} from 'axios'
import { visibleDocument } from '@/tools/evidence/visible'
import {type Candidate, type Result, stages, decide, missingFacts} from '@/tools/qualification/rules'

// JSON preserves the unconverted HTML, upstream status and effective URL together.
export const qualify = async (
  page:Candidate, save:(row:Result)=>Promise<void>, key = process.env.STRING_API_KEY?.trim(), adapter?:AxiosAdapter
) => {
  const rows:Result[] = []
  for(const settings of stages(page)){
    if(!key && 'waitUntil' in settings) break
    const start=Date.now()
    const response=await axios.post('https://request.usestring.ai/v1/fetch',settings,{
      headers:key?{Authorization:'Bearer '+key}:{}, timeout:60000,
      maxRedirects:0, maxContentLength:15*1024*1024, validateStatus:()=>true,adapter
    }).catch(()=>null)
    const payload=response?.data
    const html=typeof payload?.data==='string'?payload.data:''
    const observed=visibleDocument(html)
    const row:Result={
      at:new Date(start).toISOString(),ms:Date.now()-start,settings,
      id:String(response?.headers['x-request-id']??''),status:response?.status??0,
      origin:Number(payload?.statusCode??0),finalUrl:String(payload?.finalUrl??''),
      bytes:Buffer.byteLength(html), missing:missingFacts(observed,page.facts),
      denied:observed.denied,
      errorType:response ? payload?.errorType : 'TransportError',
      refusal:response?.headers['x-string-refusal']
    }
    await save(row)
    rows.push(row)
    if(!('pending' in decide(page,rows))) break
  }
  return decide(page,rows)
}

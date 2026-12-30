import axios, {type AxiosAdapter} from 'axios'
import { visibleDocument } from '@/tools/evidence/visible'
import {type Candidate, type Result, stages, decide, missingFacts} from '@/tools/qualification/rules'

type NetworkRecord = {
  request?:{url?:string}
  response?:{body?:string,bodyOmitted?:string,statusCode?:number}
}
type Observation = {
  matchedResponse?:{url?:string,statusCode?:number}
  xhr?:NetworkRecord[]
  xhrTruncated?:boolean
}

// Keep only matches against predetermined public facts. The browser's network
// records can contain cookies, opaque request parameters and user information.
const sheetEvidence = (page:Candidate, html:string, payload:Observation): NonNullable<Result['worksheet']> => {
  const xhr = Array.isArray(payload.xhr) ? payload.xhr : []
  const streamPath = new URL(page.url).pathname.replace(/\/edit$/, '/streamrows')
  const sameStream = (value?:string) => {
    const url = value && URL.parse(value)
    return !!url && url.origin==='https://docs.google.com' && url.pathname===streamPath
  }
  const matched = payload.matchedResponse
  const record = xhr.find(row=>sameStream(row.request?.url))?.response
  const omitted = record?.bodyOmitted
  const responseOnly = !!matched
  return {
    responseOnly, xhrTruncated: payload.xhrTruncated===true,
    stream: (matched?.statusCode===200 && sameStream(matched.url)) || (record?.statusCode===200 && record.body)
      ? 'returned' : omitted==='unavailable'||omitted==='too_large'||omitted==='budget_exhausted' ? omitted : 'unobserved',
    raw:page.facts.filter(fact=>html.includes(fact)),
    network:page.facts.filter(fact=>xhr.some(row=>row.response?.body?.includes(fact))),
    htmlRows:responseOnly?0:(html.match(/<tr\b/gi)??[]).length,
    canvas:responseOnly?0:(html.match(/<canvas\b/gi)??[]).length,
  }
}

// JSON preserves the unconverted HTML, upstream status and effective URL together.
export const qualify = async (
  page:Candidate, save:(row:Result)=>Promise<void>, key = process.env.STRING_API_KEY?.trim(), adapter?:AxiosAdapter
) => {
  const rows:Result[] = []
  for(const settings of stages(page)){
    if(!key && ('waitUntil' in settings || 'actions' in settings)) break
    const start=Date.now()
    const response=await axios.post('https://request.usestring.ai/v1/fetch',settings,{
      headers:key?{Authorization:'Bearer '+key}:{}, timeout:90000,
      maxRedirects:0, maxContentLength:15*1024*1024, validateStatus:()=>true,adapter
    }).catch(()=>null)
    const payload=response?.data
    const html=typeof payload?.data==='string'?payload.data:''
    const worksheet=page.worksheet ? sheetEvidence(page,html,payload??{}) : undefined
    const observed=visibleDocument(worksheet?.responseOnly?'':html)
    const row:Result={
      at:new Date(start).toISOString(),ms:Date.now()-start,settings,
      id:String(response?.headers['x-request-id']??''),status:response?.status??0,
      origin:Number(payload?.statusCode??0),finalUrl:String(payload?.finalUrl??''),
      bytes:Buffer.byteLength(html), missing:missingFacts(observed,page.facts),
      denied:observed.denied,
      errorType:response ? payload?.errorType ?? (payload?.error || payload?.timedOutActions?.length ? 'ActionError':undefined) : 'TransportError',
      refusal:response?.headers['x-string-refusal'],
      worksheet
    }
    await save(row)
    rows.push(row)
    if(!('pending' in decide(page,rows))) break
    if(page.worksheet && !adapter)await Bun.sleep(Math.max(0,1050-(Date.now()-start)))
  }
  return decide(page,rows)
}

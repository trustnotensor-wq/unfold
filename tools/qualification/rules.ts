import { matchFacts, visibleDocument } from '@/tools/evidence/visible'

export type Candidate = {
  url:string
  reference:string
  permission:string
  facts:string[]
  frames:boolean
  worksheet?: { rows: number }
}

export const stages = ({url,frames,worksheet}:Candidate) => {
  const baseline = {url,format:'json'}
  const rendered = {...baseline,executeJS:true}
  const waited = {...rendered,waitUntil:'networkidle0'}
  const strongest = frames ? {...waited,includeIframes:true} : waited
  if (worksheet) {
    const canvas = {
      ...waited,includeIframes:true,captureXHR:{iframes:true},
      actions:[
        {type:'wait',selector:'canvas',timeout:12000},
        {type:'wait',milliseconds:6000},
        {type:'waitForNetworkIdle',concurrency:2,idleTime:750,timeout:15000,onTimeout:'fail'}
      ]
    }
    const stream = {...rendered,actions:[
      {type:'waitForResponse',url:'/streamrows',statusCodes:[200],timeout:28000,asResult:true}
    ]}
    return [baseline,rendered,waited,{...waited,includeIframes:true},canvas,stream,canvas]
  }
  return [baseline,rendered,waited,...(frames?[strongest]:[]),strongest]
}

export type Result = {
  settings:ReturnType<typeof stages>[number]
  id:string
  status:number
  origin:number
  finalUrl:string
  missing:string[]
  at:string
  ms:number
  bytes:number
  denied:boolean
  errorType?:string
  refusal?:string
  worksheet?: {
    htmlRows:number
    canvas:number
    raw:string[]
    network:string[]
    stream:'unavailable'|'too_large'|'budget_exhausted'|'returned'|'unobserved'
    responseOnly:boolean
    xhrTruncated:boolean
  }
}

export const missingFacts = (html:string | ReturnType<typeof visibleDocument>,facts:string[]) => {
  const page = typeof html === 'string' ? visibleDocument(html) : html
  const observed = new Set(matchFacts(page.text, facts))
  return facts.filter(fact=>!observed.has(fact))
}

const incomplete = (reason:string) => ({state:'inconclusive', reason, id:null} as const)
export const decide = (candidate:Candidate, results:Result[]) => {
  const controls = stages(candidate)
  const ids = new Set<string>()
  const worksheetFacts = new Set<string>()
  if(!results.length || results.length>controls.length) return incomplete('invalid coverage')
  for(const [i,result] of results.entries()){
    if(JSON.stringify(result.settings)!==JSON.stringify(controls[i])) return incomplete('request mismatch')
    if(result.status!==200 || result.origin!==200 || result.denied || result.refusal || result.errorType || !result.bytes)
      return incomplete('check upstream, quota or access policy')
    if(!result.missing.length) return {state:'excluded',reason:'source retrieved',id:null} as const
    if(!/^[A-Za-z0-9][A-Za-z0-9._:-]{7,79}$/.test(result.id) || ids.has(result.id))
      return incomplete('missing or reused request ID')
    ids.add(result.id)
    if(candidate.worksheet){
      const gid = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[\w-]+\/edit\?gid=(0|[1-9]\d{0,9})$/.exec(candidate.url)?.[1]
      const evidence=result.worksheet
      if(!gid || !evidence || ![candidate.url,candidate.url+'#gid='+gid].includes(result.finalUrl))
        return incomplete('unverified worksheet or tab')
      const setting=controls[i]
      if(evidence.responseOnly !== ('actions' in setting && Array.isArray(setting.actions) && 'asResult' in setting.actions[0]))
        return incomplete('mismatched response observation')
      if(evidence.xhrTruncated!==false || evidence.stream==='too_large' || evidence.stream==='budget_exhausted')
        return incomplete('incomplete worksheet capture')
      if(evidence.responseOnly && evidence.stream!=='returned')return incomplete('no matching response')
      if('captureXHR' in setting){
        if(!evidence.canvas)return incomplete('no rendered canvas')
        // An observed stream may omit the body. The response-only control checks it separately.
        if(evidence.stream!=='returned' && evidence.stream!=='unavailable')return incomplete('no observed row stream')
      }
      for(const fact of [...evidence.raw,...evidence.network])worksheetFacts.add(fact)
      if(candidate.facts.every(fact=>evidence.raw.includes(fact)||evidence.network.includes(fact)))
        return {state:'excluded',reason:'reference facts present in source or network',id:null} as const
    } else if(result.finalUrl!==candidate.url) return incomplete('verify redirected identity')
  }
  if(results.length!==controls.length) return {...incomplete('missing wait, frame or repeat evidence'),pending:true}
  if(!candidate.facts.some(fact=>!worksheetFacts.has(fact) && results.every(r=>r.missing.includes(fact))))
    return incomplete('gap not reproducible')
  return {state:'candidate',reason:'repeated gap requires independent review',id:results.at(-1)!.id} as const
}

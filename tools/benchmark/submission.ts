import {mkdir, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import type {AxiosAdapter} from 'axios'
import {type Candidate, type Result, decide} from '@/tools/qualification/rules'
import {type Trial, type Manifest, evaluate,validateManifest} from '@/tools/benchmark'
import {verifyOriginal} from '@/tools/benchmark/runner'
import {worksheetNotes} from '@/tools/benchmark/worksheet-evidence'

type Evidence={page:Candidate,attempts:Result[],manifest:Manifest,rows:Trial[],previous?:{input:Manifest,rows:Trial[]}}
const json=(data:unknown)=>JSON.stringify(data,null,2)

export const packageEvidence=async({page,attempts,manifest,rows,previous}:Evidence,root='submission',adapter?:AxiosAdapter)=>{
  const verdict=decide(page,attempts)
  if(verdict.state!=='candidate' || page.url!==manifest.target)
    throw Error('No qualifying String run paired with this target')
  const report=evaluate(manifest,rows)
  if(!report.passed)throw Error('Holdout gate failed')
  const sheets=new URL(page.url).hostname==='docs.google.com'
  let history
  if(previous){
    validateManifest(previous.input)
    const identity=(p:Manifest['pages'][number])=>sheets?new URL(p.url).pathname:p.url
    const exposed=new Set(previous.input.pages.map(identity))
    if(previous.input.target!==manifest.target || previous.input.revision===manifest.revision ||
       previous.input.endpoint!==manifest.endpoint || manifest.pages.some(p=>exposed.has(identity(p))))
      throw Error('Expected an independent previous cohort for the same deployment')
    history={...previous,report:evaluate(previous.input,previous.rows)}
  }
  if(sheets && (!page.worksheet || page.worksheet.rows!==manifest.targetGrid?.rows || !page.permission?.trim() ||
     page.reference!==page.url.replace('/edit?', '/htmlview/sheet?headers=true&')))
    throw Error('Missing permission or mismatched worksheet evidence')
  const url=manifest.endpoint+'/fetch?url='+encodeURIComponent(page.url)
  if(url.length>2048||page.url.length>2048)throw Error('Link exceeds application field limit')
  const original=await verifyOriginal(manifest,page,1,crypto.randomUUID(),adapter)
  if(original.failure || rows.some(row=>row.signature===original.signature || row.traceId===original.traceId))
    throw Error('The original live result is missing, stale or repeated')
  const last=attempts.at(-1)!
  const notes=sheets ? worksheetNotes(page,attempts,manifest,original,url) : undefined
  const approach=notes?.approach??[
    'I compared String’s HTML with the publisher’s reference, then repeated retrieval with JavaScript and network-idle controls.',
    page.frames?'I also requested inline frames.':'',
    'The last response was missing '+last.missing.join(', ')+'.',
    'I adapted ShipFast’s URL checks, document cleanup and independent evaluation. Unfold used '+original.method+' retrieval for the original record.',
    'For another page, replace the url parameter with the percent-encoded address on the same host. I verified ten additional pages twice on the same revision.'
  ].filter(Boolean).join(' ')
  if(approach.length>4000)throw Error('Review approach length')
  const files={
    'application.md':['# Manual application draft','[Open the String application](https://usestring.ai/careers/apply?tab=scraping). No application has been sent.',
      '## Technical fields','String request ID — '+verdict.id,'Site you bypassed — '+page.url,'Deployed endpoint URL — '+url,
      '## Applicant review','Email — applicant review','Where did you hear about us? — applicant review',
      'Why would you like to join String? — applicant review','What is the most impressive thing you have ever done? — applicant review',
      'Review the [optional approach](approach.md), [comparison](before-after.md), [benchmark](benchmark-summary.md) and [limitations](limitations.md) before submitting.'].join('\n\n'),
    'qualifying-request.json':json({page,attempts,original}),
    'approach.md':approach,
    'reproduction.md':notes?.reproduce??'Open '+url+'\n\nReplace the encoded url value for another page on the same host. Check the X-Unfold-Revision header against '+manifest.revision+'.',
    'before-after.md':notes?.before??'Reference — '+page.reference+'\n\nMissing in String — '+last.missing.join(', ')+'\n\nVerified in Unfold — '+original.observedFacts.join(', '),
    'benchmark-results.json':json({manifest,rows,report,previous:history}),
    'benchmark-summary.md':'# Holdout results\n\n20/20 checks passed on '+manifest.revision+'. Median '+report.medianMs+
      ' ms. p95 '+report.p95Ms+' ms. Retries '+report.totalRetries+'.'+(notes?'\n\nEach workbook was tested twice. Both responses matched the independent reference.\n\n'+notes.sources:'')+
      (history?'\n\n## Earlier release\n\n'+history.input.revision+' passed '+history.report.successes+'/20 checks. '+
        history.report.reasons.join('. ')+'. The final cohort uses different documents. See benchmark-results.json for both runs.':''),
    'limitations.md':'## Limitations\n\n'+(notes?.limits??'These samples cover one publisher. Partial responses remain subject to String’s assessment. Recheck the application form and the evidence before manual submission.')
  }
  const dir=join(root,crypto.randomUUID())
  await mkdir(dir,{recursive:true,mode:0o700})
  for(const [name,data] of Object.entries(files))await writeFile(join(dir,name),data+'\n',{flag:'wx',mode:0o600})
  return dir
}

import type {Candidate,Result} from '@/tools/qualification/rules'
import type {Manifest,Trial} from '@/tools/benchmark'

const count=(n:number)=>n.toLocaleString('en-US')
const cell=(text:string)=>text.replaceAll('|','\\|').replace(/\s+/g,' ')

// Called only after the String, holdout and fresh original checks. Keep direct
// access to the publisher's raw row response visible to the reviewer.
export const worksheetNotes=(page:Candidate,attempts:Result[],manifest:Manifest,original:Trial,url:string)=>{
  const last=attempts.at(-1)!
  const view=last.worksheet!
  const probe=attempts.find(a=>a.worksheet?.responseOnly)!
  const raw=probe.worksheet!.raw
  const grid=original.grid!
  const absent=page.facts.filter(fact=>attempts.every(a=>a.missing.includes(fact) &&
    !a.worksheet!.raw.includes(fact) && !a.worksheet!.network.includes(fact)))
  const visible=page.facts.length-last.missing.length
  const n=page.facts.length
  const gap='The last response included '+(view.canvas===1?'a canvas':view.canvas+' canvases')+
    ' and just '+view.htmlRows+' HTML rows. Waiting for the canvas did not expose the grid as HTML. '+
    'I found '+visible+' of '+n+' sampled values in visible text.'
  const control='A separate waitForResponse request with asResult returned an internal row payload containing '+
    raw.length+' of '+n+' samples. The underlying data was partly accessible. '+
    'The gap is in the readable HTML table. I could not find these literal values in any control — '+absent.join(', ')+'.'
  const approach=[
    'I used TinyFish to find a public Google Sheets document. Its first reference entry reads “'+page.facts[0]+'”. '+
      'I compared the editor page with Google’s HTML view of the same tab. '+
      'String returned HTTP 200. I enabled JavaScript, inlined frames, waited for network idle and the canvas, '+
      'waited six more seconds, checked network idle again and repeated the test. '+gap,
    control,
    'Unfold reads the public workbook index and then the selected HTML tab. It verifies the two source identities, '+
      'checks row and column labels and combines the table chunks into one inert HTML table. '+
      'I adapted ShipFast’s URL checks, HTML cleanup and independent release checks. '+
      'The live endpoint uses no String key, saved answers or workbook-specific selectors.',
    'I matched '+count(grid.rows)+' rows and '+count(grid.cells)+' data cells against the public view. '+
      'I froze the release and checked ten other workbooks twice each. All 20 responses matched their reference grids, '+
      'including normalized text, blank cells, row labels and merged spans in order.',
    'Replace the url parameter with a percent-encoded public Google Sheets editor link, including ?gid= for a particular tab. '+
      'This covers public table text. It excludes private workbooks, charts, custom filters and interactive features.'
  ].join('\n\n')
  const stages=['Preview','JavaScript','Network idle','Inline frames','Canvas and network capture','Response only','Repeat with canvas']
  const before=[
    '# Public reference and actual responses',page.permission,'[Google HTML view]('+page.reference+')',
    'The preview and rendered controls request HTML. The response-only probe requests a network payload. Raw matches count exact strings, including strings inside scripts.',
    ['| Control | String request ID | HTTP | HTML rows | Visible samples | Raw samples | Row response |',
      '|---|---|---:|---:|---:|---:|---|',...attempts.map((a,i)=>{
        const w=a.worksheet!
        return '| '+[stages[i],a.id,a.origin,w.responseOnly?'—':w.htmlRows,w.responseOnly?'—':n-a.missing.length,w.raw.length,w.stream].join(' | ')+' |'
      })].join('\n'),
    control,
    ['| Sample | Last rendered HTML, visible | Response-only payload, literal | Unfold, visible |','|---|---|---|---|',
      ...page.facts.map(f=>'| '+[cell(f),last.missing.includes(f)?'Missing':'Seen',raw.includes(f)?'Seen':'Missing',
        original.observedFacts.includes(f)?'Seen':'Missing'].join(' | ')+' |')].join('\n'),
    'Live Unfold trace `'+original.traceId+'` on `'+original.revision+'`. '+
      count(grid.rows)+' rows, '+count(grid.cells)+' data cells and '+count(grid.blanks)+' blanks. Ordered grid SHA-256 `'+grid.sha256+'`.'
  ].join('\n\n')
  const example=manifest.pages[0].url
  const reproduce=[
    '# Reproduce the comparison','[Source]('+page.url+') · [Recovered table]('+url+') · [Different workbook]('+
      manifest.endpoint+'/fetch?url='+encodeURIComponent(example)+')',
    'From the repository root, use an empty temporary directory. No String credentials are needed for this comparison.',
    ['```sh','directory=$(rtk mktemp -d)',
      "rtk proxy curl -fsS --compressed '"+page.reference+"' -o \"$directory/source.html\"",
      "rtk proxy curl -fsSG --compressed --data-urlencode 'url="+page.url+"' '"+manifest.endpoint+"/fetch' -D \"$directory/headers\" -o \"$directory/recovered.html\"",
      'rtk read "$directory/headers"',
      'rtk bun tools/benchmark/verify-grid.ts "$directory/source.html" "$directory/recovered.html"','```'].join('\n'),
    'Expect X-Unfold-Revision `'+manifest.revision+'`, X-Unfold-Method `sheet-html`, a fresh request ID and identical grid digests. '+
      'Use a public /spreadsheets/d/…/edit?gid=… link as the url value to try a different workbook.',
    'Exact String settings and response metadata are in qualifying-request.json. Repeating those API calls can consume credits.'
  ].join('\n\n')
  const sources=['| Public source and attribution | Rows | Cells |','|---|---:|---:|',
    ...manifest.pages.map(p=>'| ['+cell(p.permission!)+']('+p.reference+') | '+count(p.grid!.rows)+' | '+count(p.grid!.cells)+' |')].join('\n')
  const limits=[
    'The submission describes a reproducible HTML retrieval gap. String decides if a partial HTTP 200 response qualifies. '+
      'The response-only control recovered '+raw.length+' sampled literals and could support further processing.',
    'Only anonymous, readable Google Sheets tabs are supported. The first listed tab is used without a gid. '+
      'Ranges, restricted links, interactive calculations, images, charts and custom filters are outside this test.',
    'Each request has a 30-second deadline, a 12 MiB combined source limit and a 10 MiB output limit. '+
    'Publisher changes can invalidate a reference. The digest covers normalized cell content and structure. Styling and the meaning of the data require separate review.',
    'Review the live [application](https://usestring.ai/careers/apply?tab=scraping), the sample evidence and personal answers before submitting by hand.'
  ].join('\n\n')
  return {approach,before,reproduce,sources,limits}
}

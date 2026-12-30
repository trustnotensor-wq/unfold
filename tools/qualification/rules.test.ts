import {test,expect} from 'bun:test'
import {decide, missingFacts, stages, type Candidate,type Result} from '@/tools/qualification/rules'
import { visibleDocument, matchFacts } from '@/tools/evidence/visible'

export const sample: Candidate = {
 url:'https://public.example/reports?q=1', reference:'https://public.example/source',
 permission:'public test',facts:['Company One','Revenue 42','Notes complete'],frames:true
}
const trials = stages(sample).map((settings,i):Result => ({
  settings, id:'request-00'+i, status:200, origin:200, finalUrl:sample.url,
  missing:['Revenue 42'], at:new Date().toISOString(), ms:42, bytes:800, denied:false
}))
test('T-001 / T-002 / T-003 exclude any control restoring full source',()=>{
 for(const result of trials) expect(decide(sample,trials.map(t=>t===result?{...t,missing:[]}:t)).state).toBe('excluded')
})
test('T-004 / T-016 require corroborating controls for one exact target and distinct IDs',()=>{
 expect(decide(sample,trials).id).toBe(trials.at(-1)!.id)
 for(const patch of [{status:429},{status:503},{status:403},{origin:403},{denied:true},{id:''},{id:trials[0].id},{settings:{...trials[0].settings,url:'https://other.example'}},{missing:['Notes complete']}])
   expect(decide(sample,[...trials.slice(0,-1),{...trials.at(-1)!,...patch}]).state).not.toBe('candidate')
 expect(decide(sample,trials.slice(0,2)).state).toBe('inconclusive')
})
test('only visible facts count, normalized across table cells',()=>{
 expect(missingFacts('<html><body>Company One<table><tr><td>Revenue</td><td>42</td></tr></table><script>Notes complete</script></body></html>',sample.facts)).toEqual(['Notes complete'])
})

test('T-001: shared comparison keeps inline numbers intact and requires whole values', () => {
  const { text } = visibleDocument('<h1>Rates</h1><p>4<span>.</span>57, <b>20</b>%</p><p>Notes</p>')
  const facts = ['Rates', '4.57', '20%', 'Notes']
  expect(matchFacts(text, facts)).toEqual(facts)
  expect(matchFacts('120% 14.57 4.578 7,420 3.45', ['20%', '4.57', '420', '45'])).toEqual([])
  expect(matchFacts('120% or 20%', ['20%'])).toEqual(['20%'])
  expect(matchFacts('Second First', ['First', 'Second'], true)).toEqual(['First'])
  expect(matchFacts('Second First', ['First', 'Second'])).toEqual(['First', 'Second'])
})

test('T-001: only visible facts count in both String and deployment evidence', () => {
  const html = '<html><body><p>Revenue <b>42</b></p><div aria-hidden="true">Company One</div>' +
    '<p style="color:red; DISPLAY: none !important">Notes complete</p></body></html>'
  expect(missingFacts(html, sample.facts)).toEqual(['Company One', 'Notes complete'])
  expect(missingFacts('<p>Revenue 420</p>', ['42'])).toEqual(['42'])
  expect(missingFacts('<p>Rate <b>20</b>%</p>', ['20%'])).toEqual([])
})

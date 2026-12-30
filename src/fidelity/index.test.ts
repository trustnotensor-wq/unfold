import { expect, test } from 'bun:test'
import { type Capture, Failure } from '@/src/contracts'
import { cleanPage } from '@/src/fidelity'

const url = 'https://example.org/rates?month=2025-05'
const capture = (html: string): Capture => ({
  requestedUrl: url, finalUrl: url, html, bytes: Buffer.byteLength(html),
  method: 'direct', durationMs: 60, contentType: 'text/html; charset=utf-8',
})
const page = (body: string, title = 'Rates') =>
  `<!doctype html><html><head><title>${title}</title></head><body>
    <header>Global information center</header><main>${body}</main>
    <footer><p>Address, information and contact details for the entire institution.</p></footer></body></html>`
const report = (date: string, amount: string) => page(`<h1>Rates</h1><h2>Past months</h2><table>
  <tr><th>Date</th><th>Rate</th></tr><tr><td>${date}</td><td>${amount}</td></tr></table>
  <p>Final observations published after closing time.</p>`)

test('T-007 · reject HTTP 200 viewer shells, hidden text and soft denials despite verbose boilerplate', () => {
  for (const body of [
    '<h1>Daily Rates</h1><iframe src="report"></iframe>',
    '<h1>Daily Rates</h1><p>Loading selected Treasury rates.</p><table><tr><th>Amount</th></tr></table>',
    '<script>render()</script><p hidden>Monthly report pending publication.</p>',
    '<h1>Access Denied</h1><p>Please contact an administrator to request access.</p>',
    '<h1>Page Not Found</h1><p>The requested document has moved.</p>',
    '<p>Please enable JavaScript to continue.</p>',
  ]) expect(() => cleanPage(capture(page(body)))).toThrow(new Failure('incomplete'))
})

test('T-008 · distinguish financial records that share a template and retain the final section', () => {
  for (const [date, rate] of [['2025-05-01', '1.05%'], ['2025-05-02', '2.09%']]) {
    const cleaned = cleanPage(capture(report(date!, rate!)))
    expect(cleaned).toContain('<h1>Rates</h1><h2>Past months</h2>')
    expect(cleaned).toContain(`<tr><td>${date}</td><td>${rate}</td></tr>`)
    expect(cleaned).toContain('<p>Final observations published after closing time.</p>')
  }
})

test('T-009 · the parser must not repair a severed document into a success', () => {
  const full = report('2025-05-01', '1.05%')
  for (const html of [full.slice(0, full.indexOf('<p>Final')), full.slice(0, full.indexOf('published')),
    full.replace('</table>', ''), '<article><h1>Report</h1><p>Quarterly results announced</p>']) {
    expect(() => cleanPage(capture(html))).toThrow(new Failure('incomplete'))
  }
})

test('T-011 · safe output remains unchanged on replay, including a fragment and an escaped title', () => {
  for (const html of [
    '<article><h2>Terms</h2><p>Fees and <a href="policy?d=3&amp;b=1#fee">interest</a></p></article>',
    page('<p>Expenditure &amp; income</p>', 'Terms &amp; notes &lt;link&gt;'),
  ]) {
    const cleaned = cleanPage(capture(html))
    expect(cleaned).toContain('<p>')
    expect(cleanPage(capture(cleaned))).toBe(cleaned)
  }
})

test('T-007 · support links cannot rescue a pending record', () => {
  for (const state of ['<div role="status">Loading selected records.</div>', '<div aria-busy="true"></div>']) {
    const body = `<h1>Published records</h1>${state}<p><a href="/archive">View the archive</a></p>`
    expect(() => cleanPage(capture(page(body)))).toThrow(new Failure('incomplete'))
  }
})

test('005.1 · retain all siblings from an HTML fragment', () => {
  const html = '<h1>Summary</h1><p>Read this section.</p><footer>Published in March.</footer>'
  expect(cleanPage(capture(html))).toContain(html)
})

test('T-007 · an empty ARIA main with a footer or a busy main is incomplete', () => {
  for (const content of ['<div role="main"><h1>View report</h1></div>', '<main aria-busy="true"><p>Please stand by</p></main>']) {
    const html = `<html><body>${content}<footer><p>All rights reserved</p></footer></body></html>`
    expect(() => cleanPage(capture(html))).toThrow(new Failure('incomplete'))
  }
})

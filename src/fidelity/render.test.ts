import { expect, test } from 'bun:test'
import { parseHTML } from 'linkedom'
import { renderInert } from '@/src/fidelity/render'

const url = 'https://reports.example.org/annual/2025?lang=en'
const render = (body: string) => renderInert(parseHTML(`<html><body>${body}</body></html>`).document.body, url)

test('T-010 · preserve text, strip active content and never introduce a fetching attribute', () => {
  const body = `<meta http-equiv="refresh" content="1"><link rel="stylesheet" href="evil">
    <h1 onmouseover="alert(1)" style="color:red">Revenue &amp; income</h1><!-- editorial note -->
    <script>document.write(42)</script><style>@import 'evil'</style><iframe srcdoc="bad">bad</iframe>
    <object data="bad">bad</object><svg><script>bad</script></svg><img src="bad" onerror="alert(1)">
    <template><p>bad</p></template><p hidden>bad</p><video src="bad"></video>
    <p>&lt;img src=x&gt; <a href="j&#x61;vascript:alert(1)">invalid</a>
    <a href="data:text/html,foo">data</a> <a href="https://token@example.org/">token</a></p>`
  expect(render(body).replace(/\s+/g, ' ').trim()).toBe(
    '<h1>Revenue &amp; income</h1> <p>&lt;img src=x&gt; invalid data token</p>'
  )
})

test('T-011 · resolve relative hrefs without changing query order, fragments, or link text', () => {
  const body = '<p><a ping="no" href="../notes?id=3&amp;key=2#fact">Notes</a><a href="#end">last</a></p>'
  const clean = render(body)
  expect(clean).toBe('<p><a href="https://reports.example.org/notes?id=3&amp;key=2#fact">Notes</a><a href="https://reports.example.org/annual/2025?lang=en#end">last</a></p>')
  expect(render(clean)).toBe(clean)
})

test('005.1 · keep meaningful table and list semantics while discarding unknown attributes', () => {
  const table = '<table><caption>2024</caption><tr><th scope="col" colspan="2">Q2</th></tr><tr><td rowspan="2">June</td><td>0.36</td></tr></table>'
  const list = '<ol start="8"><li value="9">Nine<ul><li>Nested item</li></ul></li></ol>'
  expect(render(table + list)).toBe(table + list)
})

test('T-010 · hidden fallback text cannot become visible evidence during cleanup', () => {
  expect(render('<p>Current</p><div aria-hidden="true">Old</div><span style="display: none !important">Stale</span><p style="visibility:hidden">Draft</p>')).toBe('<p>Current</p>')
})

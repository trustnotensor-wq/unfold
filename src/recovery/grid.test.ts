import {expect,test} from 'bun:test'
import {parseHTML} from 'linkedom'
import {renderWorksheet} from '@/src/recovery/grid'

const tab = {gid:'3',title:'R&D <ledger>',name:'<2023>',url:'https://docs.google.com/spreadsheets/d/examplerows123456789012/htmlview/sheet?headers=true&gid=3'}
const source = '<html><head><meta property="og:url" content="'+tab.url.replace('&','&amp;')+'"></head><body>'+
  '<div id="sheets-viewport"><div id="3" style="display:none"><div class="ritz grid-container">'+
  '<table class="waffle grid-minimized"><thead><tr><th></th><th id="3C0">A</th><th id="3C1">B</th></tr></thead>'+
  '<tbody><tr><th id="3R0"><div>1</div></th><td colspan="2">Public &amp; shared<script>alert(1)</script></td></tr></tbody></table>'+
  '<div class="grid-chunk"><table class="waffle grid-minimized"><tbody>'+
  '<tr><th id="3R1">2</th><td></td><td><a href="https://example.org/" onclick="bad()">Facts</a></td></tr>'+
  '<tr><th id="3R2">3</th><td>12-May-2019</td><td>19.08</td></tr></tbody></table></div>'+
  '</div></div></div><script>switchToSheet(\'3\');</script></body></html>'

test('T-012 · assemble one inert table with the exact workbook, tab, blank cells, spans and tail',()=>{
  const output = renderWorksheet(source,tab)
  const {document} = parseHTML(output.html)
  expect(output.rows).toBe(3)
  expect(document.querySelectorAll('table')).toHaveLength(1)
  expect(document.querySelector('h1')?.textContent).toBe(tab.title)
  expect(document.querySelector('caption')?.textContent).toBe(tab.name)
  expect(document.querySelector('td')?.getAttribute('colspan')).toBe('2')
  expect(Array.from(document.querySelectorAll('td'),td=>td.textContent)).toEqual(['Public & shared','','Facts','12-May-2019','19.08'])
  expect(output.html).toContain('href="https://example.org/"')
  expect(output.html).not.toMatch(/<script|onclick|alert|<ledger>|display:none/)
})

test('T-007/009 · refuse a different, partial or mislabeled document',()=>{
  for(const [find,replace] of [
    ['gid=3','gid=4'],['3C1','4C1'],['id="3"','id="7"'],['3R1','3R2'],['3R2','3R4'],
    ['<th></th>','<th id="3C0">A</th>'],['id="3C1"','colspan="2" id="3C1"'],
    ['id="3R1"','rowspan="2" id="3R1"'],['<th></th>','<th></th><td>extra</td>'],
    ['>2</th>','>8</th>'],['switchToSheet(\'3\')','switchToSheet(\'9\')'],
    ['</table>',''],['</td>',''],['<td>19.08</td>',''],['</html>',''],['grid-minimized','other'],
    ['<table class=', '<table hidden class='],['<td></td>','<td style="display:none">hidden</td>'],
    ['class="grid-chunk"', 'class="grid-chunk" style="display:none"'],['colspan="2"','colspan="2.0"']
  ])expect(()=>renderWorksheet(source.replace(find,replace),tab)).toThrow()
})

test('006.4 · empty frozen-pane dividers are presentation, never drop a labeled cell',()=>{
  const frozen=source.replace('<th id="3C1">','<th class="freezebar-cell frozen-column-cell"></th><th id="3C1">')
    .replace('<tr><th id="3R1">','<tr><th class="freezebar-cell freezebar-horizontal-handle"></th><td class="freezebar-cell"></td></tr><tr><th id="3R1">')
    .replace('<td>19.08','<td class="freezebar-cell"></td><td>19.08')
  expect(renderWorksheet(frozen,tab)).toEqual(renderWorksheet(source,tab))
  expect(()=>renderWorksheet(frozen.replace('freezebar-cell"></td>','freezebar-cell">record</td>'),tab)).toThrow()
})

test('preserve leading spaces and a merged cell crossing a publisher chunk boundary',()=>{
  const merged = source.replace('colspan="2"','rowspan="2"').replace('Public &amp; shared','   Text')
    .replace('</script></td>','</script></td><td></td>').replace('<td></td><td><a','<td><a')
    .replace('Facts','').replace('12-May-2019','').replace('19.08','')
  const {document}=parseHTML(renderWorksheet(merged,tab).html)
  expect(document.querySelectorAll('tbody')).toHaveLength(1)
  expect(document.querySelector('td')?.getAttribute('rowspan')).toBe('2')
  expect(document.querySelector('td')?.textContent).toBe('   Text')
})

test('006.4 · validate sparse visible coordinates against labels and keep their original order',()=>{
  const sparse=source.replace('3C1">B','3C28">AC').replace('3R2">3','3R17">18')
  const {html,rows}=renderWorksheet(sparse,tab)
  expect(rows).toBe(3)
  expect(html).toContain('<th>AC</th>')
  expect(html).toContain('<th>18</th>')
  for(const [from,to] of [
    ['3C28">AC','3C29">AC'],['3C28">AC','3C0">A'],['3C0">A','3C30">AE'],
    ['3R17">18','3R17">17'],['3R17">18','3R0">1'],['3R17">18','3R1">2']
  ])expect(()=>renderWorksheet(sparse.replace(from,to),tab)).toThrow()
})

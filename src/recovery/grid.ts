import {parseHTML} from 'linkedom'
import {Failure} from '@/src/contracts'
import {escapeHTML, isHidden, renderInert} from '@/src/fidelity/render'
import {checkSource, type SheetTab} from '@/src/recovery/sheets'

const reject = ():never => {throw new Failure('incomplete')}
const maxOutput = 10*1024*1024

// Google hides the complete grid until its own tab switch runs. Verify that
// exact wrapper and switch before removing it. Never execute publisher JS.
const gridBounds = (source:string, tab:SheetTab) => {
  const start = source.indexOf('<table ')
  const end = source.lastIndexOf('</table>')+8
  if (start<0 || end<=start || !/<\/html>\s*$/i.test(source)) return reject()
  const {document} = parseHTML(source.slice(0,start)+'<table></table>'+source.slice(end))
  checkSource(document,tab.url)
  const grid = document.querySelector('#sheets-viewport > div > .ritz.grid-container > table')
  const switched = Array.from(document.querySelectorAll('script')).some(s=>
    s.textContent?.trim()==="switchToSheet('"+tab.gid+"');")
  const wrapper=grid?.parentElement?.parentElement
  if (!switched || !grid?.parentElement || wrapper?.id!==tab.gid || document.querySelector('input[type=password]') ||
      wrapper.hasAttribute('hidden') || wrapper.hasAttribute('aria-hidden') ||
      !/^display:none;?(?:position:relative;)?$/.test(wrapper.getAttribute('style')?.replace(/\s/g,'')??'') ||
      isHidden(grid.parentElement) || isHidden(wrapper.parentElement!) || isHidden(document.body))
    return reject()
  return {start,end}
}

// Frozen panes add unnumbered spacers to the markup. Only remove empty
// dividers, never a workbook cell with data, an ID or a span.
const removeDividers = (table:Element) => {
  for (const cell of table.querySelectorAll('td.freezebar-cell,th.freezebar-cell')) {
    const row = cell.parentElement
    if (row?.localName!=='tr' || cell.hasChildNodes() || cell.hasAttribute('id') ||
        cell.hasAttribute('colspan') || cell.hasAttribute('rowspan')) return reject()
    cell.remove()
    if (!row.children.length) row.remove()
  }
}

// The published grid may omit filtered rows and hidden columns. Validate
// coordinates against the printed headings rather than filling in any gaps.
const columnIndex = (column:Element, gid:string) => {
  const label=column.textContent?.trim()??''
  if (!/^[A-Z]{1,3}$/.test(label)) return reject()
  let position=0
  for (const letter of label) position=position*26+letter.charCodeAt(0)-64
  if (position>18278 || column.id!==gid+'C'+(position-1)) return reject()
  return position
}

// Each slot is the last visible row covered by a cell, including merged cells.
const checkRow = (tr:Element, gid:string, row:number, slots:number[], previous:number) => {
  const header = tr.firstElementChild
  const label=header?.textContent?.trim()??''
  const number=Number(label)
  if (header?.localName!=='th' || header.hasAttribute('rowspan') || header.hasAttribute('colspan') ||
      !/^[1-9]\d{0,7}$/.test(label) || number<=previous ||
      header.id!==gid+'R'+(number-1))
    return reject()
  let column = 0
  for (let cell=header.nextElementSibling; cell; cell=cell.nextElementSibling) {
    while (slots[column]>=row) column++
    const span = cell.getAttribute('colspan')??'1'
    const down = cell.getAttribute('rowspan')??'1'
    if (!/^\d+$/.test(span) || !/^\d+$/.test(down) || isHidden(cell)) return reject()
    const width = Number(span)
    const height = Number(down)
    if (cell.localName!=='td' || !Number.isSafeInteger(width) || width<1 || column+width>slots.length ||
        !Number.isSafeInteger(height) || height<1 || height>65534) return reject()
    for (let i=0;i<width;i++) {
      if (slots[column]>=row) return reject()
      slots[column++] = row+height-1
    }
  }
  if (slots.some(end=>end<row)) reject()
  return number
}

// Parse one complete publisher table at a time. Joining all source chunks
// into a single parser tree would allocate hundreds of thousands of nodes.
export const renderWorksheet = (source:string,tab:SheetTab,until=performance.now()+30_000) => {
  const {start,end} = gridBounds(source,tab)
  const title = escapeHTML(tab.title)
  const output = ['<!doctype html><html><head><meta charset="utf-8"><title>'+title+
    '</title></head><body><main><h1>'+title+'</h1><table><caption>'+escapeHTML(tab.name)+'</caption>']
  const slots:number[] = []
  let rows=0, lastRow=0, cursor=start, hasValue=false, size=0
  while (cursor<end) {
    if (performance.now()>=until) throw new Failure('timeout')
    const close = source.indexOf('</table>',cursor)
    if (close<cursor || close-cursor>2*1024*1024) return reject()
    const chunk = source.slice(cursor,close+8)
    if (chunk.indexOf('<table',1)!==-1) return reject()
    const {document} = parseHTML(chunk)
    const table = document.documentElement
    const body = table?.querySelector('tbody')
    if (!table?.matches('table.waffle.grid-minimized') || isHidden(table) || !body || isHidden(body) || body.parentElement!==table ||
        table.querySelectorAll('tbody').length!==1 || !body.children.length) return reject()
    for(const tag of ['tr','th','td','tbody']) {
      const opens = chunk.match(new RegExp('<'+tag+'\\b','gi'))?.length
      if (!opens || opens!==chunk.split('</'+tag+'>').length-1) return reject()
    }
    if(chunk.includes('freezebar-cell')) removeDividers(table)
    const head = table.querySelector('thead')
    if (cursor===start) {
      if (!head || isHidden(head) || Array.from(head.querySelectorAll('th,tr')).some(isHidden)) return reject()
      const row=head.firstElementChild
      if (head.children.length!==1 || row?.localName!=='tr' ||
          head.querySelector('td,[rowspan],[colspan]')) return reject()
      const [corner,...columns]=Array.from(row.children)
      if (corner?.localName!=='th' || corner.id || corner.textContent?.trim() ||
          columns.some(column=>column.localName!=='th')) return reject()
      const positions=columns.map(c=>columnIndex(c,tab.gid))
      if (!positions.length || positions.some((n,i)=>i>0 && n<=positions[i-1])) return reject()
      slots.push(...columns.map(()=>0))
      output.push(renderInert(head,tab.url),'<tbody>')
    } else if (head) return reject()
    for (const tr of body.children) {
      if (tr.localName!=='tr' || isHidden(tr) || !tr.firstElementChild || isHidden(tr.firstElementChild)) return reject()
      lastRow=checkRow(tr,tab.gid,++rows,slots,lastRow)
    }
    const group = renderInert(body,tab.url)
    if (!group.startsWith('<tbody>') || !group.endsWith('</tbody>')) return reject()
    const markup = group.slice(7,-8)
    hasValue ||= !!markup.replace(/<th\b[^>]*>[\s\S]*?<\/th>/g,'').replace(/<[^>]*>/g,'').trim()
    size += Buffer.byteLength(markup)
    if (size>maxOutput) return reject()
    output.push(markup)
    cursor = close+8
    if (cursor<end) {
      const next = source.indexOf('<table ',cursor)
      if (next<0 || next>=end || !/^(?:<\/div>)?\s*<div class="grid-chunk"(?: style="contain-intrinsic-size: [\w .-]+")?>\s*$/.test(source.slice(cursor,next)))
        return reject()
      cursor=next
    }
  }
  if (!rows || !hasValue || slots.some(end=>end>rows)) return reject()
  const html = output.join('')+'</tbody></table></main></body></html>'
  if (Buffer.byteLength(html)>maxOutput) return reject()
  return {html,rows}
}

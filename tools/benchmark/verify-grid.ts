import {resolve} from 'node:path'
import {parseHTML} from 'linkedom'

type Cell = [text: string, rowspan: number, colspan: number]
export type GridDigest = {rows: number, cells: number, blanks: number, sha256: string}

// HTMLRewriter sends escaped text in chunks. Decode once, after the cell is complete.
const normalizeCell = (text: string) =>
  (text.includes('&') ? parseHTML(`<span>${text}</span>`).document.documentElement.textContent! : text)
    .replace(/\s+/gu, ' ').trim()

export const gridDigest = async (response: Response, publisher: boolean): Promise<GridDigest> => {
  if (!response.ok || !response.body || response.bodyUsed) throw Error('Unreadable worksheet')
  const digest = new Bun.CryptoHasher('sha256')
  let tables = 0, rows = 0, cells = 0, blanks = 0
  let row: Cell[] | undefined
  let skipText = false
  let dividerHeader = false
  const table = publisher ? 'table.waffle.grid-minimized' : 'table'
  const parser = new HTMLRewriter()
    .on(table, {element() { tables++ }})
    .on(`${table} > tbody > tr, ${table} > tr`, {
      element(tr) {
        if (row) throw Error('Incomplete row')
        if (tr.hasAttribute('hidden') || tr.getAttribute('aria-hidden') === 'true'
          || /(?:^|;)\s*(display\s*:\s*none|visibility\s*:\s*(hidden|collapse))\b/i.test(tr.getAttribute('style') ?? '')) return
        row = []
        dividerHeader = false
        const identified = tr.hasAttribute('id')
        tr.onEndTag(() => {
          if (!row?.length) throw Error('Missing row')
          if (!identified && dividerHeader && row.length === 1 && row[0][0] === '') {
            row = undefined
            return
          }
          for (const cell of row) {
            cell[0] = normalizeCell(cell[0])
            if (!cell[0]) blanks++
          }
          if (!row[0][0]) throw Error('Missing row header')
          // Preserve row labels and boundaries, even for entirely blank data rows.
          digest.update(JSON.stringify(row) + '\n')
          rows++
          cells += row.length - 1
          row = undefined
        })
      }
    })
    .on('script,style', {
      element(el) {
        skipText = true
        el.onEndTag(() => { skipText = false })
      }
    })
    .on('th,td', {
      element(el) {
        if (!row) return
        if (el.tagName !== (row.length ? 'td' : 'th')) throw Error('Unexpected cell')
        const height = Number(el.getAttribute('rowspan') ?? 1)
        const width = Number(el.getAttribute('colspan') ?? 1)
        if (!Number.isSafeInteger(height) || !Number.isSafeInteger(width) || height < 0 || width < 1)
          throw Error('Invalid span')
        const cell: Cell = ['', height, width]
        row.push(cell)
        // Google inserts anonymous frozen-pane markers. Keep any identified or populated cell.
        if (publisher && !el.hasAttribute('id') && el.getAttribute('class')?.split(/\s+/).includes('freezebar-cell')) {
          if (el.tagName === 'th') dividerHeader = true
          else el.onEndTag(() => { if (cell[0] === '') row?.pop() })
        }
      },
      text(chunk) {
        if (!skipText && row?.length) row[row.length - 1][0] += chunk.text
      }
    })
    .on('td br, th br', {element() { if (row?.length) row[row.length - 1][0] += ' ' }})

  // Google's tab switch hides the source grid. Unfold must expose every cell without CSS or scripts.
  if (!publisher) parser.on(
    '[hidden],[aria-hidden],[inert],[style],[popover],style,link,script,template,noscript,' +
    'details:not([open]),dialog:not([open]),canvas,svg,math,video,audio,datalist,select,textarea,' +
    'object,iframe,embed,td title,th title,head table',
    {element() { throw Error('Concealed worksheet output') }}
  )

  // Bun 1.3 rejects JS-backed Response streams in transform(). Buffer bytes, never a document tree.
  parser.transform(await response.arrayBuffer())
  if (!cells || row || (!publisher && tables !== 1)) throw Error('Invalid grid')
  return {rows, cells, blanks, sha256: digest.digest('hex')}
}

const verifyGrid = async ([source, output, ...extra]: string[]) => {
  if (!source || !output || extra.length) throw Error('Expected two paths')
  const files = [source, output].map(path => Bun.file(resolve(path)))
  for (const file of files) {
    if (!await file.exists() || !file.size) throw Error('Empty or missing worksheet')
  }
  const publisher = await gridDigest(new Response(files[0]), true)
  const unfold = await gridDigest(new Response(files[1]), false)
  const match = publisher.sha256 === unfold.sha256
  console.log(JSON.stringify(match ? publisher : {publisher, unfold}))
  if (!match) process.exitCode = 1
}

if (import.meta.main) await verifyGrid(Bun.argv.slice(2)).catch(() => {
  console.error('Expected two readable worksheet HTML files (publisher, Unfold)')
  process.exitCode = 2
})

import {parseHTML} from 'linkedom'
import {Failure} from '@/src/contracts'

export const sheetHost = 'docs.google.com'
const prefix = 'https://' + sheetHost + '/spreadsheets/d/'
const validGid = (value: string) => /^(0|[1-9]\d{0,9})$/.test(value) && Number(value) <= 2147483647

// Examine the original link before the transport strips fragments. The same
// tab can occur in both the query and fragment of a Google share link.
export const sheetRequest = (raw: string) => {
  const url = URL.parse(raw)
  const book = url && /^\/spreadsheets\/d\/([A-Za-z0-9_-]{20,100})\/edit$/.exec(url.pathname)?.[1]
  if (!url || !book || raw !== url.href || !raw.startsWith(prefix+book+'/edit')) throw new Failure('denied')
  const params = url.searchParams
  const query = params.get('gid')
  const hash = url.hash ? /^#gid=(\d+)$/.exec(url.hash)?.[1] : null
  if (hash === undefined || (query !== null && hash !== null && hash !== query) ||
      params.getAll('gid').length > 1 || params.getAll('usp').length > 1 ||
      [...params.keys()].some(key=>key!=='gid' && key!=='usp') ||
      (params.has('usp') && !['sharing','drive_link','share_link'].includes(params.get('usp')!)))
    throw new Failure('denied')
  const gid = query ?? hash
  if (gid !== null && !validGid(gid)) throw new Failure('denied')
  return {indexUrl:prefix+book+'/htmlview',gid}
}

export const gridUrl = (indexUrl:string,gid:string) => indexUrl+'/sheet?headers=true&gid='+gid

// Anonymous HTML views include a canonical og:url with a sharing suffix.
export const checkSource = (document:Document, expected:string) => {
  const tags = document.querySelectorAll('meta[property="og:url"]')
  const source = tags[0]?.getAttribute('content')
  const suffix = expected.includes('?') ? '&' : '?'
  if (tags.length!==1 || (source!==expected && source!==expected+suffix+'usp=embed_facebook'))
    throw new Failure('incomplete')
}

// Decode only literal strings in the publisher's public tab catalog. Never
// evaluate a script or use a URL supplied by a cell as a network destination.
const literal = (value:string):string => {
  try {return JSON.parse(value.replace(/\\x([0-9a-f]{2})/gi,'\\u00$1'))}
  catch {throw new Failure('incomplete')}
}
const item = /items\.push\(\{name:\s*("(?:[^"\\]|\\.)*"),\s*pageUrl:\s*("(?:[^"\\]|\\.)*"),\s*gid:\s*"(\d+)",\s*initialSheet:/g
export const sheetTab = ({indexUrl,gid}:ReturnType<typeof sheetRequest>,html:string) => {
  if (!/<\/html>\s*$/i.test(html) || Buffer.byteLength(html)>1024*1024) throw new Failure('incomplete')
  const {document} = parseHTML(html)
  checkSource(document,indexUrl)
  const title = document.querySelector('#doc-title .name')?.textContent?.trim()
  const catalog = Array.from(document.querySelectorAll('script'),s=>s.textContent??'')
    .filter(script=>script.includes('items.push({name:'))
  if (!title || catalog.length!==1 || document.querySelector('input[type=password]')) throw new Failure('incomplete')
  const tabs = new Map<string,string>()
  for (const [,name,link,id] of catalog[0].matchAll(item)) {
    if (!validGid(id) || tabs.has(id) || literal(link)!==gridUrl(indexUrl,id)) throw new Failure('incomplete')
    tabs.set(id,literal(name))
  }
  const id = gid ?? tabs.keys().next().value
  if (!id || !tabs.get(id) || tabs.size !== catalog[0].split('items.push({name:').length-1)
    throw new Failure('incomplete')
  return {title,name:tabs.get(id)!,gid:id,url:gridUrl(indexUrl,id)}
}
export type SheetTab = ReturnType<typeof sheetTab>

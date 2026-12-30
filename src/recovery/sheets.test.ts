import {expect, test} from 'bun:test'
import {sheetRequest, sheetTab} from '@/src/recovery/sheets'

const book = 'https://docs.google.com/spreadsheets/d/aaaaaaaaaaBB-bb_CCCC123456789'
const view = book + '/htmlview'
const grid = view + '/sheet?headers=true&gid='
const editor = book + '/edit'
const item = (id: string, url=grid+id) =>
  'items.push({name: "Notes\\x20'+id+'", pageUrl: "' + url.replaceAll('/', '\\/').replace('=','\\x3d') +
  '", gid: "' + id + '",initialSheet: ("'+id+'" == gid)});'
const index = (items: string) => '<html><head><meta property="og:url" content="'+view+'?usp=embed_facebook"></head>' +
  '<body><span id="doc-title"><span class="name">Test &amp; report</span></span>' +
  '<script>var items = [];'+items+'</script></body></html>'

test('T-012 · accept a default tab, query or a consistent Google share fragment', () => {
  const tabs = index(item('14')+item('0'))
  expect(sheetTab(sheetRequest(editor),tabs).gid).toBe('14')
  for(const tail of ['?gid=0', '#gid=0', '?usp=sharing#gid=0', '?gid=0#gid=0']) {
    const request = sheetRequest(editor+tail)
    expect(request.indexUrl).toBe(view)
    expect(sheetTab(request,tabs)).toMatchObject({gid:'0',url:grid+'0',name:'Notes 0',title:'Test & report'})
  }
})

test('T-005 · refuse ambiguous, private, ranged or unrelated routes before retrieval', () => {
  for(const url of [editor+'?gid=0&gid=1', editor+'?gid=1#gid=2',editor+'?gid=001', editor+'?gid=-1',
    editor+'?gid=9000000000',editor+'?gid=2&range=A1',editor+'?usp=unknown',editor+'#range=A2',editor+'/extra',
    editor.replace('docs.google.com','other.example'),editor.replace('https://','https://who@'),editor.replace('/d/','/x/../d/'),
    editor.replace('https:', 'http:'),book+'/export?format=csv',editor.replace('aaaa','%2F')])
    expect(()=>sheetRequest(url)).toThrow()
})

test('T-007 · require an authorized listed tab and exact metadata, never an arbitrary source', () => {
  const request = sheetRequest(editor+'?gid=8')
  for(const html of [index(item('7')),index(item('8')+item('8')),index(item('8',grid+'9')),
    index(item('8','https://other.example/')),index(item('8')).replace('aaa','bbb'),
    index(item('8')).replace('</html>',''),'<html><body>Sign in</body></html>'])
    expect(()=>sheetTab(request,html)).toThrow()
})

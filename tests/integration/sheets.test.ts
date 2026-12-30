import {expect,test} from 'bun:test'
import {createHandler} from '@/src/http/handler'
import type {Capture} from '@/src/contracts'

const root='https://docs.google.com/spreadsheets/d/this_is_a_test_book_id'
const requestedUrl=root+'/edit?gid=12'
const finalUrl=root+'/htmlview/sheet?headers=true&gid=12'
const tab={gid:'12',name:'Facts',url:finalUrl,title:'Directory'}
const html='<html><head><meta property="og:url" content="'+finalUrl+'"></head><body>'+
  '<div id="sheets-viewport"><div id="12" style="display:none"><div class="ritz grid-container">'+
  '<table class="waffle grid-minimized"><thead><tr><th></th><th id="12C0">A</th></tr></thead>'+
  '<tbody><tr><th id="12R0">1</th><td>12-May-2019</td></tr></tbody></table></div></div></div>'+
  '<script>switchToSheet(\'12\');</script></body></html>'
const capture:Capture={method:'sheet-html',requestedUrl,finalUrl,html,tab,durationMs:15,bytes:1200,contentType:'text/html'}
const events:Record<string,unknown>[]=[]
const run=(result:Capture,encoding='')=>createHandler({host:'docs.google.com',revision:'sheet-test',
  retrieve:async()=>result,log:entry=>events.push(entry)
})(new Request('https://unfold.example/fetch?url='+encodeURIComponent(requestedUrl),{headers:{'Accept-Encoding':encoding}}))

test('006.6 · expose an inert grid and auditable method without logging source or user input',async()=>{
  const result=await run(capture)
  expect(result.status).toBe(200)
  expect(result.headers.get('x-unfold-method')).toBe('sheet-html')
  expect(result.headers.get('x-unfold-rows')).toBe('1')
  expect(result.headers.get('x-unfold-recoveries')).toBe('1')
  expect(result.headers.get('x-robots-tag')).toContain('noindex')
  const body=await result.text()
  expect(body).toContain('12-May-2019')
  expect(body).not.toContain('script')
  expect(events.at(-1)).toMatchObject({rows:1,method:'sheet-html',recoveries:1,verdict:'accepted'})
  expect(JSON.stringify(events)).not.toContain('this_is_a_test')
})

test('006.3 · reject target, selected tab, served source or route mismatches',async()=>{
  for(const result of [{...capture,tab:{...tab,gid:'11'}},{...capture,requestedUrl:requestedUrl+'0'},
    {...capture,finalUrl:finalUrl+'1'},{...capture,method:'direct' as const,finalUrl:requestedUrl}])
    expect((await run(result)).status).toBe(422)
})

test('006.6 · transfer a large table losslessly to gzip clients and respect opt-out',async()=>{
  const large={...capture,html:html.replace('12-May-2019','Public journal '.repeat(1200))}
  const plain=await run(large,'gzip;q=0, identity')
  const compressed=await run(large,'br, GZip, deflate')
  expect(plain.headers.get('content-encoding')).toBeNull()
  expect(compressed.headers.get('content-encoding')).toBe('gzip')
  expect(compressed.headers.get('vary')).toBe('Accept-Encoding')
  const bytes=await compressed.bytes()
  const text=await plain.text()
  expect(bytes.length).toBeLessThan(text.length)
  expect(new TextDecoder().decode(Bun.gunzipSync(bytes))).toBe(text)
})

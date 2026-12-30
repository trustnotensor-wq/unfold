import { expect, test } from 'bun:test'
import type { AxiosAdapter } from 'axios'
import { decide, stages, type Candidate, type Result } from '@/tools/qualification/rules'
import { qualify } from '@/tools/qualification/trial'

const page: Candidate = {
  url: 'https://docs.google.com/spreadsheets/d/aBookWithAStableIdentifier/edit?gid=29',
  reference: 'https://docs.google.com/spreadsheets/d/aBookWithAStableIdentifier/htmlview/sheet?headers=true&gid=29',
  facts: ['Archive', 'Research journal', '12-May-2019'], frames: true, permission: 'fixture',
  worksheet: { rows: 430 }
}

const simulate = async (book='aBookWithAStableIdentifier') => {
  const rows: Result[] = []
  const adapter: AxiosAdapter = async config => {
    const request = JSON.parse(config.data)
    const responseOnly = request.actions?.[0]?.asResult
    return {
      config, status: 200, statusText: 'OK', headers: { 'x-request-id': crypto.randomUUID() },
      data: {
        statusCode: 200, finalUrl: page.url + (request.executeJS ? '#gid=29' : ''),
        data: responseOnly ? 'sensitive string Research journal' :
          '<h1>Archive</h1><table><tr><td>Preview</td></tr></table><canvas></canvas>',
        ...(responseOnly ? {matchedResponse: {statusCode: 200, url: 'https://docs.google.com/spreadsheets/d/'+book+'/streamrows?key=secret'}} : {}),
        xhr: request.captureXHR ? [{ request: {url:'https://docs.google.com/spreadsheets/d/aBookWithAStableIdentifier/streamrows?key=secret'}, response:{statusCode:200,bodyOmitted:'unavailable'}}] : undefined
      }
    }
  }
  await qualify(page, async row => {rows.push(row)}, 'private', adapter)
  return rows
}

test('a row stream belonging to a different document cannot qualify this page',async()=>{
  const rows=await simulate('aDifferentWorkbookIdentifier')
  expect(decide(page,rows).state).toBe('inconclusive')
  expect(rows.at(-1)?.worksheet?.stream).toBe('unobserved')
})

test('worksheet controls keep network and page evidence separate, redact bodies and match only the same tab', async () => {
  const rows = await simulate()
  expect(rows.length).toBe(7)
  expect(rows.map(r=>r.settings)).toEqual(stages(page))
  expect(rows.at(-1)?.settings).toEqual(rows[4].settings)
  expect(rows[4].worksheet).toMatchObject({canvas:1,htmlRows:1,stream:'unavailable'})
  expect(rows[5].worksheet).toMatchObject({responseOnly:true,raw:['Research journal']})
  expect(JSON.stringify(rows)).not.toMatch(/sensitive|secret|private/)
  expect(decide(page, rows)).toMatchObject({state:'candidate',id:rows.at(-1)!.id})
  for(const finalUrl of [page.url+'#gid=28', page.url+'#gid=29&range=A1', page.url.replace('29','31')])
    expect(decide(page,[...rows.slice(0,-1),{...rows.at(-1)!,finalUrl}]).state).toBe('inconclusive')
  for(const patch of [{canvas:0},{raw:page.facts},{network:page.facts},{responseOnly:true}])
    expect(decide(page,[...rows.slice(0,-1),{...rows.at(-1)!,worksheet:{...rows[6].worksheet!,...patch}}]).state).not.toBe('candidate')
  expect(decide(page,rows.map((r,i)=>i===5 ? {...r,worksheet:{...r.worksheet!,raw:page.facts}}:r)).state).toBe('excluded')
})

test('worksheet qualification requires one fact absent from every visible, raw and network observation', async () => {
  const rows = await simulate()
  // The title is visible and the response-only probe supplies the journal name.
  // If any control also supplies the date, no consistent gap remains.
  for (const channel of ['raw', 'network'] as const) {
    const controls = structuredClone(rows)
    controls[channel === 'raw' ? 5 : 6].worksheet![channel].push(page.facts[2])
    expect(decide(page, controls)).toMatchObject({state: 'inconclusive', id: null})
  }
})

test('canvas controls must observe the stream without truncation, even when its body is unavailable', async () => {
  const rows = await simulate()
  for (const index of [4, 6]) {
    for (const patch of [{stream:'unobserved'}, {stream:'too_large'}, {stream:'budget_exhausted'}, {xhrTruncated:true}]) {
      const controls = structuredClone(rows)
      Object.assign(controls[index].worksheet!, patch)
      expect(decide(page, controls)).toMatchObject({state: 'inconclusive', id: null})
    }
    rows[index].worksheet!.stream = 'returned'
    expect(decide(page, rows).state).toBe('candidate')
  }
  rows[5].worksheet!.xhrTruncated = true
  expect(decide(page, rows).state).toBe('inconclusive')
})

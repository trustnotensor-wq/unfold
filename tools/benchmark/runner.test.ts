import { expect, test } from 'bun:test'
import type { AxiosAdapter } from 'axios'
import type { Manifest } from '@/tools/benchmark/manifest'
import { runBenchmark, type Trial } from '@/tools/benchmark/runner'

const manifest: Manifest = {
  endpoint: 'https://unfold.example.org',
  target: 'https://archive.example.org/development',
  revision: 'b3d579a',
  pages: Array.from({ length: 10 }, (_, i) => ({
    url: 'https://archive.example.org/reports?year=2024&id=' + i,
    facts: ['Report ' + i, 'Net & cash', '₹98', 'Closing notes'],
  })),
}

test('record ordered visible facts and every failure without transmitting expected values', async () => {
  const rows: Trial[] = []
  const requested: string[] = []
  const adapter: AxiosAdapter = async config => {
    const i = requested.push(config.url!) - 1
    if (i === 1) throw new Error('private network detail')
    const body = '<h1>Report ' + i % 10 + '</h1><table><tr><td>Net &amp; cash</td><td>₹98</td></tr></table><p>Closing notes</p>'
    const changes: Record<number, string> = {
      2: body.replace('₹98', '₹980'),
      3: body.replace('Closing notes', '<script>Closing notes</script>'),
      4: body.replace('Closing notes', '<span hidden>Closing notes</span>'),
      5: body.replace('Report 5', 'Report 6'),
      9: body.replace('₹98', '₹98.65'),
      10: body.replace('₹98', '₹98,000'),
      11: body.replace('₹98', '₹980 posted, corrected to ₹98'),
      12: '<h1>Wrong document</h1><div style="display:none">' + body + '</div>',
      13: '<h1>Access denied</h1>' + body,
      14: body.replace('₹98', '<b>₹9</b>8'),
    }
    return {
      status: i === 6 ? 502 : 200, statusText: '', config,
      data: '<html><body>' + (changes[i] ?? body) + '</body></html>',
      headers: {
        'x-unfold-request-id': 'request-' + i,
        'x-unfold-revision': i === 7 ? 'stale' : manifest.revision,
        'x-unfold-method': 'direct',
        'x-unfold-retries': '0',
        'content-type': i === 8 ? 'application/json' : 'text/html; charset=utf-8',
      },
    }
  }
  await runBenchmark(manifest, async row => {
    expect(requested.length).toBe(rows.length + 1)
    rows.push(row)
  }, adapter)
  expect(rows).toHaveLength(20)
  expect(requested).toEqual([1, 2].flatMap(() => manifest.pages.map(page =>
    manifest.endpoint + '/fetch?url=' + encodeURIComponent(page.url))))
  expect(rows[0].observedFacts).toEqual(manifest.pages[0].facts)
  expect(rows[0].failure).toBeNull()
  expect(rows.slice(1, 11).every(row => row.failure !== null)).toBe(true)
  expect(JSON.stringify(rows)).not.toContain('private network detail')
  expect(rows[11].failure).toBeNull()
  expect(rows[12].failure).toBe('missing-facts')
  expect(rows[13].failure).toBe('invalid-document')
  expect(rows.slice(14).every(row => !row.failure)).toBe(true)
})

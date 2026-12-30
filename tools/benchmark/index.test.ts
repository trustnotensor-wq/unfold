import { expect, test } from 'bun:test'
import { evaluate, runBenchmark, type Manifest, type Trial } from '@/tools/benchmark'

const manifest: Manifest = {
  endpoint: 'https://unfold.example.org',
  target: 'https://archive.example.org/seed',
  revision: 'b3d579a',
  pages: Array.from({ length: 10 }, (_, i) => ({
    url: 'https://archive.example.org/reports?id=' + i,
    facts: ['Issuer ' + i, 'Dividend $' + (i + 8), 'Notes to accounts'],
  })),
}

const collect = async () => {
  const rows: Trial[] = []
  await runBenchmark(manifest, async trial => { rows.push(trial) }, async config => {
    const { facts } = manifest.pages[rows.length % 10]
    return {
      config, status: 200, statusText: 'OK',
      data: '<html><body><h1>' + facts[0] + '</h1><p>' + facts[1] + '</p><p>' + facts[2] + '</p></body></html>',
      headers: {
        'content-type': 'text/html', 'x-unfold-method': 'direct', 'x-unfold-retries': '0',
        'x-unfold-request-id': crypto.randomUUID(), 'x-unfold-revision': manifest.revision,
      },
    }
  })
  return rows
}

test('T-017: complete independent sample pairs pass, including p95 and even median', async () => {
  const rows = (await collect()).map((row, i) => ({ ...row, elapsedMs: i + 1 }))
  expect(evaluate(manifest, rows)).toMatchObject({
    attempts: 20, expected: 20, passed: true, successes: 20, reasons: [],
    medianMs: 10.5, p95Ms: 19, totalRetries: 0,
  })
  expect(evaluate(manifest, rows).totalBytes).toBeGreaterThan(0)
})

test('T-013: fail closed on missing, repeated, mismatched or stale evidence', async () => {
  const rows = await collect()
  expect(evaluate(manifest, rows.slice(1)).passed).toBe(false)
  expect(evaluate(manifest, [...rows, rows[1]]).passed).toBe(false)
  expect(evaluate(manifest, [rows[1], ...rows.slice(1)]).passed).toBe(false)
  expect(evaluate({ ...manifest, target: manifest.pages[3].url }, rows).passed).toBe(false)
  for (const changes of [
    { revision: 'different' }, { traceId: rows[1].traceId }, { signature: rows[1].signature },
    { runId: crypto.randomUUID() }, { method: '' }, { target: manifest.pages[0].url },
    { sample: 2 as const }, { url: manifest.target }, { status: 403 }, { elapsedMs: -1 },
    { endpoint: 'https://elsewhere.example.org' }, { observedFacts: rows[1].observedFacts },
    { observedFacts: rows[0].observedFacts.slice(0, -1) }, { failure: 'timeout' },
  ]) {
    const report = evaluate(manifest, [{ ...rows[0], ...changes }, ...rows.slice(1)])
    expect(report.passed).toBe(false)
    expect(report.reasons.length).toBeGreaterThan(0)
  }
})

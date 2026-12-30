import { expect, mock, test } from 'bun:test'
import { Readable } from 'node:stream'
import { acquire, createAcquirer } from '@/src/retrieval'

const host = 'www.gov.uk'
const original = 'https://www.gov.uk/records?ref=a%2Fb'
const html = '<article><h1>VAT rates</h1><p>Standard rate 20%</p></article>'
const response = (statusCode = 200, location?: string) => Object.assign(Readable.from([Buffer.from(html)]), {
  statusCode,
  headers: { 'content-type': 'text/html', location },
  complete: true,
})
const publicDns = async () => ['199.232.100.144']
const signal = new AbortController().signal

test('004.1 / T-014 fetch fresh content each call, preserve query precision and re-pin each redirect', async () => {
  const resolve = mock(async () => [`199.232.100.${++calls}`])
  let calls = 0
  const request = mock(async (url: URL, _ip: string) =>
    url.pathname === '/records' ? response(302, '/vat-rates') : response())
  const capture = createAcquirer(resolve, request)
  for (let n = 0; n < 2; n++) {
    const result = await capture(original, host, signal)
    expect(result).toMatchObject({
      requestedUrl: original, finalUrl: 'https://www.gov.uk/vat-rates',
      bytes: Buffer.byteLength(html), html, contentType: 'text/html', method: 'direct',
    })
    expect(result.durationMs).toBeGreaterThanOrEqual(0)
  }
  expect(request.mock.calls[0][0].href).toBe(original)
  expect(request.mock.calls.map(([, ip]) => ip)).toEqual([
    '199.232.100.1', '199.232.100.2', '199.232.100.3', '199.232.100.4',
  ])
})

test('003.1 / T-005 reject foreign redirects before second lookup or request', async () => {
  const resolve = mock(publicDns)
  const request = mock(async () => response(301, '//foreign.example/report'))
  await expect(createAcquirer(resolve, request)(original, host, signal)).rejects.toThrow('denied')
  expect(request).toHaveBeenCalledTimes(1)
  expect(resolve).toHaveBeenCalledTimes(1)
})

test('003.2 / T-005 refuse a private answer on redirect to the same host', async () => {
  let count = 0
  const resolve = async () => (++count === 1 ? publicDns() : ['10.0.0.1'])
  const request = mock(async () => response(307, '/record'))
  await expect(createAcquirer(resolve, request)(original, host, signal)).rejects.toThrow('denied')
  expect(request).toHaveBeenCalledTimes(1)
})

test('004.2 stop after five redirects, never follow a sixth', async () => {
  let i = 0
  const request = mock(async () => response(308, '/step/' + ++i))
  await expect(createAcquirer(publicDns, request)(original, host, signal)).rejects.toThrow('upstream')
  expect(request).toHaveBeenCalledTimes(6)
})

test('004.2 reject partial status, upstream outages and missing redirect targets', async () => {
  for (const status of [206, 302, 503]) {
    const run = createAcquirer(publicDns, async () => response(status))
    await expect(run(original, host, signal)).rejects.toThrow(status === 206 ? 'incomplete' : 'upstream')
  }
})

test('004.2 / T-006 timeout interrupts DNS and late answers cannot cause network activity', async () => {
  const dns = Promise.withResolvers<string[]>()
  const request = mock(async () => response())
  const run = createAcquirer(() => dns.promise, request)
  await expect(run(original, host, AbortSignal.timeout(10))).rejects.toThrow('timeout')
  dns.resolve(['199.232.100.144'])
  await Bun.sleep(1)
  expect(request).not.toHaveBeenCalled()
  await expect(acquire(original, host, AbortSignal.abort())).rejects.toThrow('timeout')
})

test('004.2 / T-006 timeout closes unfinished document streams', async () => {
  const stream = Object.assign(new Readable({ read: () => {} }), {
    statusCode: 200, complete: false, headers: { 'content-type': 'text/html' },
  })
  const run = createAcquirer(publicDns, async () => stream)
  await expect(run(original, host, AbortSignal.timeout(10))).rejects.toThrow('timeout')
  expect(stream.destroyed).toBeTrue()
})

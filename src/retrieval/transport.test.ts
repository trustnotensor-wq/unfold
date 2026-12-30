import { expect, test } from 'bun:test'
import { Readable } from 'node:stream'
import { pinnedOptions, readDocument } from '@/src/retrieval/transport'

const source = (parts: Buffer[], extra: Record<string, string> = {}, complete = true) =>
  Object.assign(Readable.from(parts), {
    headers: { 'content-type': 'text/html; charset=UTF-8', ...extra }, complete, statusCode: 200,
  })

test('003.2 HTTPS dials only a checked IP while retaining TLS and HTTP origin', () => {
  const url = new URL('https://www.gov.uk/records?issuer=a%26b&date=2024')
  expect(pinnedOptions(url, '199.232.100.144', AbortSignal.timeout(1000))).toMatchObject({
    hostname: '199.232.100.144',
    servername: 'www.gov.uk',
    path: '/records?issuer=a%26b&date=2024',
    agent: false,
    rejectUnauthorized: true,
    headers: { Host: 'www.gov.uk', 'Accept-Encoding': 'identity' },
  })
})

test('004.1 preserve multibyte text across chunks and count bytes', async () => {
  const html = '<p>Budget (£20)</p>'
  const bytes = Buffer.from(html)
  const split = bytes.indexOf('£') + 1
  expect(await readDocument(source([bytes.subarray(0, split), bytes.subarray(split)]))).toEqual({
    html, contentType: 'text/html; charset=UTF-8', bytes: bytes.length,
  })
})

test('004.2 fail closed on truncated or malformed responses', async () => {
  const chunk = Buffer.from('<p>unfinished')
  for (const invalid of [
    source([chunk], {}, false), source([chunk], { 'content-length': '900' }),
    source([Buffer.from([0xc3])]), source([]),
  ]) await expect(readDocument(invalid)).rejects.toThrow('incomplete')
})

test('004.2 reject excess bytes with or without declared size', async () => {
  const limit = 10 * 1024 * 1024
  await expect(readDocument(source([], { 'content-length': String(limit + 1) }))).rejects.toThrow('incomplete')
  await expect(readDocument(source([Buffer.alloc(limit), Buffer.from('x')]))).rejects.toThrow('incomplete')
})

test('006.5 enforce the remaining shared budget in bytes, including multibyte and chunked text', async () => {
  const parts = [Buffer.from('£'), Buffer.from('20')]
  await expect(readDocument(source(parts),3)).rejects.toThrow('incomplete')
  await expect(readDocument(source(parts,{'content-length':'4'}),3)).rejects.toThrow('incomplete')
  expect((await readDocument(source(parts),4)).html).toBe('£20')
})

test('004.2 unsupported compression, encodings and document types fail before decoding', async () => {
  for (const headers of [
    { 'content-type': 'application/pdf' }, { 'content-type': 'text/html; charset=bad' },
    { 'content-encoding': 'gzip' },
  ] as Record<string, string>[]) {
    await expect(readDocument(source([], headers))).rejects.toThrow('unsupported')
  }
})

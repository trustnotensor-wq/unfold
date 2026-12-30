import type { IncomingMessage } from 'node:http'
import { get, type RequestOptions } from 'node:https'
import { Failure, type Capture } from '@/src/contracts'

const directLimit = 10 * 1024 * 1024
export type SourceResponse = Pick<IncomingMessage, 'headers' | 'complete' | 'statusCode'> &
  AsyncIterable<Uint8Array> & { destroy: () => void }

// Connect to the vetted address, never another DNS lookup. Avoid connection pooling across pins.
export const pinnedOptions = (url: URL, address: string, signal: AbortSignal): RequestOptions => ({
  hostname: address,
  servername: url.hostname,
  port: 443,
  path: url.pathname + url.search,
  agent: false,
  rejectUnauthorized: true,
  signal,
  headers: {
    Host: url.hostname,
    'User-Agent': 'Unfold/1.0 (public document retrieval)',
    Accept: 'text/html, application/xhtml+xml',
    'Accept-Encoding': 'identity',
  },
})

export const requestPinned = (url: URL, address: string, signal: AbortSignal) =>
  new Promise<SourceResponse>((resolve, reject) => {
    get(pinnedOptions(url, address, signal), resolve).once('error', reject)
  })

export const readDocument = async (response: SourceResponse, maxBytes = directLimit): Promise<Pick<Capture, 'html' | 'contentType' | 'bytes'>> => {
  if (!Number.isSafeInteger(maxBytes) || maxBytes<=0 || maxBytes>12*1024*1024) throw new Failure('incomplete')
  const contentType = response.headers['content-type'] ?? ''
  const encoding = response.headers['content-encoding'] ?? 'identity'
  const charset = /;\s*charset\s*=\s*["']?([^\s;"']+)/i.exec(contentType)?.[1] ?? 'utf-8'
  if (!/^(?:text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(contentType) ||
      !/^utf-?8$|^us-ascii$/i.test(charset) || encoding.toLowerCase() !== 'identity') {
    throw new Failure('unsupported')
  }
  const length = response.headers['content-length']
  if (length && Number(length) > maxBytes) throw new Failure('incomplete')

  // Identity encoding bounds both transfer and decoded data even for chunked pages.
  const chunks: Uint8Array[] = []
  let bytes = 0
  for await (const chunk of response) {
    bytes += chunk.byteLength
    if (bytes > maxBytes) throw new Failure('incomplete')
    chunks.push(chunk)
  }
  if (!bytes || !response.complete || (length && Number(length) !== bytes)) throw new Failure('incomplete')
  try {
    const html = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, bytes))
    return { html, contentType, bytes }
  } catch {
    throw new Failure('incomplete')
  }
}

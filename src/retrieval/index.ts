import { lookup } from 'node:dns/promises'
import { Failure, type Capture } from '@/src/contracts'
import { approvedUrl, publicAddress } from '@/src/retrieval/policy'
import { readDocument, requestPinned, type SourceResponse } from '@/src/retrieval/transport'

const redirects = new Set([301, 302, 303, 307, 308])
const maxRedirects = 5
const resolveHost = async (host: string) => (await lookup(host, { all: true })).map(record => record.address)

// ShipFast clone/crawler.ts manual redirects, narrowed to one exact origin and one shared deadline.
export const createAcquirer = (resolve: typeof resolveHost, request: typeof requestPinned) =>
  async (requestedUrl: string, host: string, signal: AbortSignal): Promise<Capture> => {
    const started = performance.now()
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(30_000)])
    const cancelled = Promise.withResolvers<never>()
    let response: SourceResponse | undefined
    const stop = () => {
      response?.destroy()
      cancelled.reject(new Failure('timeout'))
    }
    const retrieve = async (): Promise<Capture> => {
      let url = approvedUrl(requestedUrl, host)
      for (let hop = 0; hop <= maxRedirects; hop++) {
        const addresses = await resolve(url.hostname)
        deadline.throwIfAborted()
        response = await request(url, publicAddress(addresses), deadline)
        try {
          deadline.throwIfAborted()
          const { statusCode, headers } = response
          if (statusCode && redirects.has(statusCode) && headers.location) {
            url = approvedUrl(headers.location, host, url)
            continue
          }
          if (statusCode === 206 || headers['content-range']) throw new Failure('incomplete')
          if (statusCode !== 200) throw new Failure('upstream')
          const document = await readDocument(response)
          return {
            ...document, requestedUrl, finalUrl: url.href, method: 'direct',
            durationMs: Math.round(performance.now() - started),
          }
        } finally {
          response.destroy()
          response = undefined
        }
      }
      throw new Failure('upstream')
    }

    if (deadline.aborted) throw new Failure('timeout')
    deadline.addEventListener('abort', stop, { once: true })
    try {
      // DNS lookup itself has no abort option. Race it and check cancellation again before connecting.
      return await Promise.race([retrieve(), cancelled.promise])
    } catch (error) {
      if (deadline.aborted) throw new Failure('timeout')
      throw error instanceof Failure ? error : new Failure('upstream')
    } finally {
      deadline.removeEventListener('abort', stop)
    }
  }

export const acquire = createAcquirer(resolveHost, requestPinned)

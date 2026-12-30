import { lookup } from 'node:dns/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { Failure, type Capture } from '@/src/contracts'
import { sheetHost, sheetRequest, sheetTab, type SheetTab } from '@/src/recovery/sheets'
import { approvedUrl, publicAddress } from '@/src/retrieval/policy'
import { readDocument, requestPinned, type SourceResponse } from '@/src/retrieval/transport'

const redirects = new Set([301, 302, 303, 307, 308])
const maxRedirects = 5
const sheetLimit = 12 * 1024 * 1024
const resolveHost = async (host: string) => (await lookup(host, { all: true })).map(record => record.address)

// One publisher clock per service, including concurrent requests and both
// source reads. Recheck after waking because several requests may be queued.
const paceSheets = () => {
  let next = 0
  return async (signal:AbortSignal) => {
    while (next>performance.now()) await delay(Math.ceil(next-performance.now()),undefined,{signal})
    signal.throwIfAborted()
    next = performance.now()+1010
  }
}

// ShipFast clone/crawler.ts manual redirects, narrowed to one exact origin and one shared deadline.
export const createAcquirer = (resolve: typeof resolveHost, request: typeof requestPinned) => {
  const pace = paceSheets()
  return async (requestedUrl: string, host: string, signal: AbortSignal): Promise<Capture> => {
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
      const sheet = url.hostname===sheetHost ? sheetRequest(requestedUrl) : undefined
      let tab:SheetTab|undefined
      let used = 0
      if (sheet) url = approvedUrl(sheet.indexUrl,host)
      for (let hop = 0; hop <= maxRedirects; hop++) {
        const address = publicAddress(await resolve(url.hostname))
        if (sheet) await pace(deadline)
        deadline.throwIfAborted()
        response = await request(url, address, deadline)
        try {
          deadline.throwIfAborted()
          const { statusCode, headers } = response
          if (sheet && statusCode && (redirects.has(statusCode) || [401,403].includes(statusCode)))
            throw new Failure('denied')
          if (statusCode && redirects.has(statusCode) && headers.location) {
            url = approvedUrl(headers.location, host, url)
            continue
          }
          if (statusCode === 206 || headers['content-range']) throw new Failure('incomplete')
          if (statusCode !== 200) throw new Failure('upstream')
          const document = await readDocument(response, sheet ? tab ? sheetLimit-used : 1024*1024 : undefined)
          if (sheet && !tab) {
            used = document.bytes
            tab = sheetTab(sheet,document.html)
            url = approvedUrl(tab.url,host)
            continue
          }
          return {
            ...document, requestedUrl, finalUrl: url.href, bytes:used+document.bytes,
            ...(tab ? {method:'sheet-html' as const,tab} : {method:'direct' as const}),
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
}

export const acquire = createAcquirer(resolveHost, requestPinned)

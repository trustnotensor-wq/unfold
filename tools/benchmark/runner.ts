import { createHash, randomUUID } from 'node:crypto'
import axios, { type AxiosAdapter } from 'axios'
import { matchFacts, visibleDocument } from '@/tools/evidence/visible'
import { type Manifest, validateManifest } from '@/tools/benchmark/manifest'
import { gridDigest, type GridDigest } from '@/tools/benchmark/verify-grid'

export type Trial = {
  runId: string; at: string; endpoint: string; target: string; url: string; sample: 1 | 2
  revision: string; status: number; traceId: string; method: string; retries: number
  elapsedMs: number; bytes: number; observedFacts: string[]; signature: string; failure: string | null
  grid?:GridDigest
  recoveries?:number
}

export const compareGrid = (expected:GridDigest, actual?:GridDigest) =>
  actual?.rows===expected.rows && actual.cells===expected.cells &&
  actual.blanks===expected.blanks && actual.sha256===expected.sha256

// Independent of production fidelity checks. A plausible title or hidden fallback
// cannot stand in for visible, ordered facts from the requested document.
const inspect = (html: string, facts: string[]) => {
  const { text, denied, unsafe } = visibleDocument(html)
  if (unsafe || denied) throw new Error('unsafe or inaccessible document')
  const observedFacts = matchFacts(text, facts, true)
  // ShipFast clone/crawler.ts compares normalized text to detect repeated shells.
  return { observedFacts, signature: createHash('sha256').update(text).digest('hex') }
}

const capture = async (
  manifest: Manifest, page: Manifest['pages'][number], sample: 1 | 2, runId: string, adapter?: AxiosAdapter,
): Promise<Trial> => {
  const { endpoint, target } = manifest
  const trial: Trial = {
    runId, endpoint, target, sample, url: page.url, at: new Date().toISOString(),
    revision: '', status: 0, traceId: '', method: '', retries: 0,
    elapsedMs: 0, bytes: 0, observedFacts: [], signature: '', failure: null,
  }
  const start = performance.now()
  try {
    const { data, status, headers } = await axios.get<string>(
      endpoint + '/fetch?url=' + encodeURIComponent(page.url),
      { adapter, timeout: 35_000, signal: AbortSignal.timeout(35_000), maxRedirects: 0,
        maxContentLength: 10 * 1024 * 1024, responseType: 'text', validateStatus: () => true },
    )
    trial.status = status
    trial.bytes = Buffer.byteLength(data)
    trial.traceId = String(headers['x-unfold-request-id'] ?? '')
    trial.revision = String(headers['x-unfold-revision'] ?? '')
    trial.method = String(headers['x-unfold-method'] ?? '')
    const retries = String(headers['x-unfold-retries'] ?? '')
    if (retries === '1') trial.retries = 1
    if (status !== 200) trial.failure = 'http-' + status
    else if (!/^text\/html(?:;|$)/i.test(String(headers['content-type']))) trial.failure = 'content-type'
    else if (trial.revision !== manifest.revision) trial.failure = 'revision'
    else if (!trial.traceId || !trial.method || !/^[01]$/.test(retries)) trial.failure = 'missing-trace'
    else {
      Object.assign(trial, inspect(data, page.facts))
      if (trial.observedFacts.length !== page.facts.length) trial.failure = 'missing-facts'
      const reference=page.url===manifest.target ? manifest.targetGrid : page.grid
      if(reference){
        trial.grid=await gridDigest(new Response(data),false)
        trial.recoveries=Number(headers['x-unfold-recoveries'])
        if (trial.method!=='sheet-html'||trial.recoveries!==1 ||
            String(headers['x-unfold-rows'])!==String(trial.grid.rows))trial.failure='worksheet-provenance'
        else if(!compareGrid(reference,trial.grid))trial.failure='grid-mismatch'
      }
    }
  } catch (err) {
    trial.failure = trial.status ? 'invalid-document' :
      axios.isAxiosError(err) && ['ECONNABORTED', 'ERR_CANCELED', 'ETIMEDOUT'].includes(err.code ?? '') ?
        'timeout' : 'transport'
  }
  trial.elapsedMs = Math.round(performance.now() - start)
  return trial
}

export const runBenchmark = async (
  manifest: Manifest, onTrial: (trial: Trial) => Promise<void>, adapter?: AxiosAdapter,
): Promise<void> => {
  const frozen = structuredClone(manifest)
  validateManifest(frozen)
  const runId = randomUUID()
  for (const sample of [1, 2] as const) {
    for (const page of frozen.pages) await onTrial(await capture(frozen, page, sample, runId, adapter))
  }
}

export { capture as verifyOriginal }

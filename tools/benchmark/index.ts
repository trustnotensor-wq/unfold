import { type Manifest, validateManifest } from '@/tools/benchmark/manifest'
import { compareGrid, type Trial } from '@/tools/benchmark/runner'

export { type Manifest, validateManifest } from '@/tools/benchmark/manifest'
export { type Trial, runBenchmark } from '@/tools/benchmark/runner'

const nonnegative = (n: number) => Number.isSafeInteger(n) && n >= 0
const present = (s: string) => typeof s === 'string' && s.trim().length > 0

// Adapted from ShipFast scripts/art-director-loop/promotion-gate.ts.
// Count independent (page, sample) pairs rather than relying on aggregate success.
export const evaluate = (manifest: Manifest, trials: Trial[]) => {
  const reasons: string[] = []
  const failures: Record<string, number> = Object.create(null)
  const signatures = new Map<string, string>()
  const traces = new Set<string>()
  const remaining = new Map<string, Manifest['pages'][number]>()
  try {
    validateManifest(manifest)
    for (const page of manifest.pages)
      for (const sample of [1, 2]) remaining.set(sample + ':' + page.url, page)
  } catch {
    reasons.push('Invalid holdout manifest')
  }

  const timings: number[] = []
  let successes = 0, totalBytes = 0, totalRetries = 0
  for (const [index, trial] of trials.entries()) {
    const key = trial?.sample + ':' + trial?.url
    const expected = remaining.get(key)
    remaining.delete(key)
    if (nonnegative(trial?.elapsedMs)) timings.push(trial.elapsedMs)
    if (nonnegative(trial?.bytes)) totalBytes += trial.bytes
    if (nonnegative(trial?.retries)) totalRetries += trial.retries
    const reject = (reason: string) => {
      failures[reason] = (failures[reason] ?? 0) + 1
      reasons.push('Trial ' + (index + 1) + ': ' + reason)
    }
    if (!expected || ![1, 2].includes(trial.sample)) reject('unexpected-or-duplicate')
    else if (trial.failure !== null) reject(present(trial.failure) ? trial.failure : 'missing-verdict')
    else if (trial.endpoint !== manifest.endpoint || trial.target !== manifest.target ||
      trial.revision !== manifest.revision || !present(trial.runId) || trial.runId !== trials[0]?.runId)
      reject('deployment-or-run-mismatch')
    else if (!present(trial.traceId) || traces.has(trial.traceId) || !present(trial.method) ||
      !present(trial.at) || !Number.isFinite(Date.parse(trial.at))) reject('invalid-trace')
    else if (trial.status !== 200 || !nonnegative(trial.elapsedMs) || !nonnegative(trial.bytes) ||
      !trial.bytes || ![0, 1].includes(trial.retries)) reject('invalid-response')
    else if (JSON.stringify(expected.facts) !== JSON.stringify(trial.observedFacts)) reject('incorrect-facts')
    else if (expected.grid && (trial.method!=='sheet-html' || trial.recoveries!==1 ||
      !compareGrid(expected.grid,trial.grid))) reject('grid-mismatch')
    else if (!/^[a-f0-9]{64}$/.test(trial.signature) ||
      (signatures.has(trial.signature) && signatures.get(trial.signature) !== trial.url)) reject('incorrect-document')
    else {
      traces.add(trial.traceId)
      signatures.set(trial.signature, trial.url)
      successes++
    }
  }
  if (remaining.size) reasons.push('Missing trials: ' + remaining.size)
  timings.sort((a, b) => a - b)
  const n = timings.length
  const medianMs = n ? (timings[Math.floor((n - 1) / 2)] + timings[Math.floor(n / 2)]) / 2 : null
  const p95Ms = n ? timings[Math.ceil(n * 0.95) - 1] : null
  return {
    passed: reasons.length === 0 && successes === 20, reasons, expected: 20,
    attempts: trials.length, successes, medianMs, p95Ms, totalBytes, totalRetries, failures,
  }
}

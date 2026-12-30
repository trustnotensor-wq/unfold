import { expect, test } from 'bun:test'
import { validateManifest, type Manifest } from '@/tools/benchmark/manifest'

const manifest: Manifest = {
  endpoint: 'https://unfold.example.org',
  target: 'https://archive.example.org/seed',
  revision: 'b3d579a',
  pages: Array.from({ length: 10 }, (_, i) => ({
    url: 'https://archive.example.org/reports?id=' + i,
    facts: ['Issuer ' + i, 'Dividend $' + (i + 8), 'Notes to accounts'],
  })),
}

test('T-013: freeze exactly ten distinct independent reports with identity, value and closing facts', () => {
  expect(() => validateManifest(manifest)).not.toThrow()
  const rest = manifest.pages.slice(1)
  for (const page of [
    { ...manifest.pages[0], url: manifest.target },
    { ...manifest.pages[0], url: manifest.pages[3].url + '#other' },
    { ...manifest.pages[0], url: 'https://unrelated.example.org/report' },
    { ...manifest.pages[0], facts: ['blank', ' ', 'tail'] },
    { ...manifest.pages[0], facts: ['title', 'tail'] },
    { ...manifest.pages[0], facts: manifest.pages[3].facts },
  ]) expect(() => validateManifest({ ...manifest, pages: [page, ...rest] })).toThrow()
  expect(() => validateManifest({ ...manifest, pages: rest })).toThrow()
  for (const endpoint of ['http://unfold.example.org', 'https://api.example.org/fetch', 'https://localhost', 'https://127.0.0.1'])
    expect(() => validateManifest({ ...manifest, endpoint })).toThrow()
})

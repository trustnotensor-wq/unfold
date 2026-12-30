import { isIP } from 'node:net'
import type { GridDigest } from '@/tools/benchmark/verify-grid'

export type Manifest = {
  endpoint: string
  target: string
  targetGrid?: GridDigest
  revision: string
  pages: { url: string; facts: string[]; grid?: GridDigest; reference?: string; permission?: string }[]
}

export const cleanText = (text: string) => text.replace(/\s+/gu, ' ').trim()

const publicUrl = (raw: string) => {
  const url = new URL(raw)
  if (url.protocol !== 'https:' || url.username || url.password || url.port || raw.includes('#') ||
      isIP(url.hostname) || !url.hostname.includes('.') || /(?:\.localhost|\.local|\.)$/.test(url.hostname))
    throw new Error('Expected a public HTTPS URL without a fragment, credentials or custom port')
  return url
}

const validGrid = (grid?:GridDigest) => grid &&
  [grid.rows,grid.cells,grid.blanks].every(n=>Number.isSafeInteger(n)&&n>=0) &&
  grid.rows>0 && grid.cells>grid.blanks && /^[a-f0-9]{64}$/.test(grid.sha256)

export const validateManifest = ({ endpoint, target, pages, revision, targetGrid }: Manifest): void => {
  const source = publicUrl(target)
  const service = publicUrl(endpoint)
  if (service.origin !== endpoint || service.origin === source.origin)
    throw new Error('Expected a separate deployment origin without a trailing slash or path')
  if (typeof revision !== 'string' || !revision.trim() || !Array.isArray(pages) || pages.length !== 10)
    throw new Error('Freeze a revision and exactly ten unseen pages')

  const seen = new Set<string>()
  const references = new Set<string>()
  const books = new Set<string>()
  for (const page of [{ url:target,grid:targetGrid } as Manifest['pages'][number], ...pages]) {
    const url = publicUrl(page.url)
    if (source.hostname==='docs.google.com') {
      const book = /^\/spreadsheets\/d\/([\w-]{20,100})\/edit$/.exec(url.pathname)?.[1]
      if (!book || books.has(book) || !/^\?gid=(?:0|[1-9]\d{0,9})$/.test(url.search) || !validGrid(page.grid))
        throw Error('Expected distinct public workbooks with complete source evidence')
      books.add(book)
      if (page.url!==target && (!page.permission?.trim() ||
           page.reference!==page.url.replace('/edit?', '/htmlview/sheet?headers=true&')))
        throw Error('Invalid reference for this worksheet')
    }
    // Compare canonical identities only. The runner sends the original URL intact.
    url.searchParams.sort()
    if (url.origin !== source.origin || seen.has(url.href))
      throw new Error('Each holdout must differ from the target and other pages on its host')
    seen.add(url.href)
  }
  for (const { facts } of pages) {
    if (!Array.isArray(facts) || facts.length < 3 || facts.some(f => typeof f !== 'string' || !cleanText(f)))
      throw new Error('Supply identity, value and final section facts in document order')
    const normalized = facts.map(cleanText)
    const key = JSON.stringify(normalized)
    if (new Set(normalized).size !== facts.length || references.has(key))
      throw new Error('Reference facts must distinguish each document')
    references.add(key)
  }
}

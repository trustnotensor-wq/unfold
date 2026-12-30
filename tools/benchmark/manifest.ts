import { isIP } from 'node:net'

export type Manifest = {
  endpoint: string
  target: string
  revision: string
  pages: { url: string; facts: string[] }[]
}

export const cleanText = (text: string) => text.replace(/\s+/gu, ' ').trim()

const publicUrl = (raw: string) => {
  const url = new URL(raw)
  if (url.protocol !== 'https:' || url.username || url.password || url.port || raw.includes('#') ||
      isIP(url.hostname) || !url.hostname.includes('.') || /(?:\.localhost|\.local|\.)$/.test(url.hostname))
    throw new Error('Expected a public HTTPS URL without a fragment, credentials or custom port')
  return url
}

export const validateManifest = ({ endpoint, target, pages, revision }: Manifest): void => {
  const source = publicUrl(target)
  const service = publicUrl(endpoint)
  if (service.origin !== endpoint || service.origin === source.origin)
    throw new Error('Expected a separate deployment origin without a trailing slash or path')
  if (typeof revision !== 'string' || !revision.trim() || !Array.isArray(pages) || pages.length !== 10)
    throw new Error('Freeze a revision and exactly ten unseen pages')

  const seen = new Set<string>()
  const references = new Set<string>()
  for (const page of [{ url: target }, ...pages]) {
    const url = publicUrl(page.url)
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

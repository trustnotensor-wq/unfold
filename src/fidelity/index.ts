import { parseHTML } from 'linkedom'
import { type Capture, Failure } from '@/src/contracts'
import { escapeHTML, renderInert } from '@/src/fidelity/render'

const denial = /^(?:access denied|forbidden|unauthorized|not found|page not found|404\b|403\b|just a moment|verify (?:that )?you are human|(?:please )?enable javascript|sign in to continue)\b/i
const loading = /^(?:loading\b|please wait\b)/i
const normalize = (text: string | null) => text?.replace(/\s+/g, ' ').trim() ?? ''

// HTML parsers synthesize closing tags. Check for missing source boundaries
// before trusting the recovered tree, including fragments without html/body.
const checkBoundaries = (document: Document, source: string) => {
  const primary = document.querySelector('main,[role="main"]') ?? document.documentElement
  if (!primary || primary.getAttribute('aria-busy') === 'true') throw new Failure('incomplete')
  const pending = Array.from(primary.querySelectorAll('[role="status"],[aria-live]'))
    .some(status => !status.closest('[hidden]') && loading.test(normalize(status.textContent)))
  if (pending || primary.querySelector('[aria-busy="true"]')) throw new Failure('incomplete')
  if ((document.querySelector('html,body') && !/<\/(?:html|body)\s*>/i.test(source)) ||
      source.trimEnd().endsWith('<')) throw new Failure('incomplete')
  for (const tag of ['main', 'article', 'table']) {
    const opened = document.querySelectorAll(tag).length
    if (opened && (source.match(new RegExp(`</${tag}\\s*>`, 'gi'))?.length ?? 0) < opened)
      throw new Failure('incomplete')
  }
}

// As in ShipFast seo-crawl-lib, evaluate observed document facts offline.
// Only the private benchmark knows which exact values a particular URL must contain.
const checkContent = (html: string) => {
  const { document } = parseHTML(html)
  const primary = document.querySelector('main,[role="main"]') ?? document.body
  const heading = normalize(primary.querySelector('h1')?.textContent ?? null)
  const text = normalize(primary.textContent)
  const prose = Array.from(primary.querySelectorAll('p,li,dd,pre,blockquote,td')).some(node => {
    const value = normalize(node.textContent)
    return value && !loading.test(value) && !denial.test(value)
  })
  if (!text || denial.test(document.title.trim()) || denial.test(heading) ||
      denial.test(text) || (!prose && (text.length < 100 || loading.test(text))))
    throw new Failure('incomplete')
}

export const cleanPage = (capture: Capture): string => {
  const { document } = parseHTML(capture.html)
  checkBoundaries(document, capture.html)
  const body = document.querySelector('body') ?? document.querySelector('html')
    ?? parseHTML(`<html><body>${capture.html}</body></html>`).document.body
  const title = escapeHTML(document.querySelector('title')?.textContent ?? '')
  const markup = renderInert(body, capture.finalUrl)
  const output = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body>${markup}</body></html>`
  checkContent(output)
  return output
}

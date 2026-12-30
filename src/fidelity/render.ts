import { Failure } from '@/src/contracts'

// Adapted from ShipFast lib/sanitize-clone-html.ts. Emit fresh markup from a
// small vocabulary. No source node, attribute bag or raw innerHTML is reused.
const skip = new Set([
  'head', 'title', 'script', 'style', 'template', 'iframe', 'object', 'embed', 'applet',
  'svg', 'math', 'canvas', 'video', 'audio', 'button', 'select', 'textarea', 'nav',
])
const allow = new Set([
  'main', 'article', 'section', 'header', 'footer', 'address', 'aside', 'div', 'span',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a', 'abbr', 'time', 'strong', 'em', 'b',
  'i', 'u', 's', 'sub', 'sup', 'small', 'del', 'ins', 'mark', 'cite', 'q', 'blockquote',
  'code', 'pre', 'figure', 'figcaption', 'dl', 'dt', 'dd', 'ul', 'ol', 'li', 'table',
  'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'details', 'summary',
])

export const escapeHTML = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const link = (href: string | null, base: string) => {
  if (!href?.trim()) return ''
  const url = URL.parse(href, base)
  return url && ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol) && !url.username && !url.password
    ? ` href="${escapeHTML(url.href)}"` : ''
}

const attributes = (element: Element, tag: string, base: string) => {
  if (tag === 'a') return link(element.getAttribute('href'), base)
  const keys = tag === 'td' || tag === 'th' ? ['scope', 'colspan', 'rowspan']
    : tag === 'ol' ? ['start'] : tag === 'li' ? ['value'] : []
  return keys.map(key => {
    const value = element.getAttribute(key)
    const valid = key === 'scope' ? /^(row|col|rowgroup|colgroup)$/ : /^-?\d+$/
    return value && valid.test(value) ? ` ${key}="${value}"` : ''
  }).join('')
}

const hiddenStyle = /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|content-visibility\s*:\s*hidden)\s*(?:!\s*important\s*)?(?:;|$)/i

export const isHidden = (element:Element) => element.hasAttribute('hidden') ||
  element.getAttribute('aria-hidden')?.toLowerCase()==='true' ||
  hiddenStyle.test(element.getAttribute('style')??'')

export const renderInert = (body: Element, base: string) => {
  const render = (node: Node, depth: number): string => {
    if (depth > 256) throw new Failure('incomplete')
    if (node.nodeType === 3) return escapeHTML(node.nodeValue ?? '')
    if (node.nodeType !== 1) return ''
    const element = node as Element
    const tag = element.localName.toLowerCase()
    if (skip.has(tag) || isHidden(element)) return ''
    if (tag === 'br' || tag === 'hr') return `<${tag}>`
    const inner = Array.from(element.childNodes, child => render(child, depth + 1)).join('')
    if (!allow.has(tag)) return inner
    const attrs = attributes(element, tag, base) + (element.getAttribute('role') === 'main' ? ' role="main"' : '')
    return tag === 'a' && !attrs ? inner : `<${tag}${attrs}>${inner}</${tag}>`
  }
  return render(body, 0)
}

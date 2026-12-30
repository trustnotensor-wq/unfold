import { parseHTML } from 'linkedom'

// Compare the same visible text on both sides, independently of production cleanup.
const normalize = (value: string) => value.replace(/\s+/gu, ' ').trim()
const denial = /^(?:access (?:denied|restricted)|forbidden|unauthorized|permission denied|sign in|log[ -]?in|captcha|just a moment|attention required|verify (?:that )?you are human|please (?:log in|sign in)|(?:401|403)\b)/i
const hiddenStyle = /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|content-visibility\s*:\s*hidden)\s*(?:!\s*important\s*)?(?:;|$)/i

export const visibleDocument = (html: string) => {
  const { document } = parseHTML(/<body\b/i.test(html) ? html : '<html><body>' + html + '</body></html>')
  const title = normalize(document.querySelector('title')?.textContent ?? '')
  // String serializes rendered shadow DOM inside declarative templates. Preserve
  // those descendants for comparison while still ignoring inert templates.
  for (let depth = 0; ; depth++) {
    const roots = document.querySelectorAll('template[shadowrootmode="open" i],template[shadowrootmode="closed" i]')
    if (!roots.length) break
    if (depth >= 32) throw Error('Excessive nested shadow roots in evidence')
    for (const root of roots) {
      while (root.firstChild) root.before(root.firstChild)
      root.remove()
    }
  }
  const unsafe = !!document.querySelector('script,iframe,object,embed,style,form')
  for (const el of document.querySelectorAll('head,title,script,style,noscript,template,[hidden],[aria-hidden="true" i]')) el.remove()
  for (const el of document.querySelectorAll('[style]'))
    if (hiddenStyle.test(el.getAttribute('style') ?? '')) el.remove()
  const body = document.querySelector('body')
  // LinkeDOM can concatenate a preceding heading's last digit with the
  // first cell of an uncaptioned table.
  for (const table of document.querySelectorAll('table')) table.before(' ')
  for (const cell of document.querySelectorAll('td,th')) cell.append(' ')
  const text = normalize(body?.innerText ?? '')
  const heading = normalize(body?.querySelector('h1,[role="heading"],h2')?.textContent ?? '')
  const denied = /(?:access denied|login required|sign in|captcha|just a moment|attention required|forbidden)/i.test(title) ||
    [title, heading].some(value => denial.test(value)) ||
    (!heading && denial.test(text)) || !!document.querySelector('form input[type=password]')
  return { text, denied, unsafe }
}

// Qualification rejects the case if all source facts are present, even if reordered.
// A deployed result must additionally preserve the reference's reading order.
export const matchFacts = (text: string, facts: string[], ordered = false) => {
  const observed: string[] = []
  let offset = 0
  for (const raw of facts) {
    const fact = normalize(raw)
    if (!fact) continue
    let pos = text.indexOf(fact, offset)
    while (pos !== -1) {
      const end = pos + fact.length
      const prefix = /^\d/.test(fact) && /\d[.,]?$/.test(text.slice(Math.max(pos - 2, 0), pos))
      const suffix = /\d$/.test(fact) && /^[.,]?\d/.test(text.slice(end, end + 2))
      if (!prefix && !suffix) {
        observed.push(raw)
        if (ordered) offset = end
        break
      }
      pos = text.indexOf(fact, pos + 1)
    }
  }
  return observed
}

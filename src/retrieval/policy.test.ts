import { test, expect } from 'bun:test'
import { approvedUrl, publicAddress } from '@/src/retrieval/policy'

const host = 'www.gov.uk'

test('003.1 preserve escaped paths, ordered query parameters and relative redirects', () => {
  const url = approvedUrl('https://www.gov.uk/notice/2024?id=a%2Fb&id=c#notes', host)
  expect(url.href).toBe('https://www.gov.uk/notice/2024?id=a%2Fb&id=c')
  expect(approvedUrl('../vat-rates?year=2024', host, url).href).toBe('https://www.gov.uk/vat-rates?year=2024')
})

test('003.1 reject malformed URLs, credentials, unapproved hosts, protocols and ports', () => {
  expect(() => approvedUrl('not a URL', host)).toThrow('invalid')
  const from = new URL('https://www.gov.uk/vat-rates')
  for (const target of [
    'https://www.gov.uk:444/notice', 'https://a:b@www.gov.uk', 'http://www.gov.uk', '//www.gov.uk.example.org/',
    '//api.gov.uk', 'file:///etc/passwd', 'https://www.gov.uk@evil.test/', 'https://www.gov.uk./',
  ]) expect(() => approvedUrl(target, host, from)).toThrow('denied')
  for (const denied of ['127.0.0.1', 'localhost', 'localhost.', '[::1]', 'metadata.google.internal']) {
    expect(() => approvedUrl('https://' + denied, denied)).toThrow('denied')
  }
})

test('003.2 reject all of a mixed DNS result and IPv4-compatible special ranges', () => {
  const ok = '199.232.100.144'
  for (const denied of [
    'not-an-address', '0.0.0.0', '127.0.0.1', '10.0.0.1', '172.31.1.1', '192.168.0.1', '169.254.169.254',
    '100.64.0.1', '192.0.2.4', '198.18.2.1', '203.0.113.3', '224.0.0.1', '240.0.0.1', '::', '::ffff:7f00:1',
    '::ffff:127.0.0.1', '2001:db8::1', '2002:a00::', 'fd00::12', 'fe80::1', '64:ff9b::1', '3fff:2::1',
  ]) expect(() => publicAddress([ok, denied])).toThrow('denied')
  expect(() => publicAddress([])).toThrow('upstream')
  expect(publicAddress(['2a04:4e42:59::144', ok])).toBe(ok)
  expect(publicAddress(['2a04:4e42:59::144'])).toBe('2a04:4e42:59::144')
})

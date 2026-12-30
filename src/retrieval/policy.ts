import { BlockList, isIP } from 'node:net'
import { Failure } from '@/src/contracts'

// Adapted from ShipFast clone/security.ts. Unfold accepts only one named HTTPS origin.
export const approvedUrl = (raw: string, host: string, base?: URL): URL => {
  const url = URL.parse(raw, base)
  if (!url || !raw.trim()) throw new Failure(base ? 'upstream' : 'invalid')
  const name = url.hostname
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      name !== host.toLowerCase() || !name.includes('.') || name.endsWith('.') ||
      name.endsWith('.localhost') || name.endsWith('.internal') || isIP(name) || name.startsWith('[')) {
    throw new Failure('denied')
  }
  url.hash = ''
  return url
}

const reserved = new BlockList()
for (const [network, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 3],
] as const) reserved.addSubnet(network, prefix)

const globalV6 = new BlockList()
globalV6.addSubnet('2000::', 3, 'ipv6')
for (const [network, prefix] of [
  ['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20],
] as const) reserved.addSubnet(network, prefix, 'ipv6')

const routable = (ip: string) => isIP(ip) === 4
  ? !reserved.check(ip)
  : isIP(ip) === 6 && !ip.includes('%') && globalV6.check(ip, 'ipv6') && !reserved.check(ip, 'ipv6')

// Refuse mixed answers before choosing an address. Prefer IPv4 on dual-stack hosts.
export const publicAddress = (addresses: string[]): string => {
  if (!addresses.length) throw new Failure('upstream')
  if (!addresses.every(routable)) throw new Failure('denied')
  return addresses.find(address => isIP(address) === 4) ?? addresses[0]
}

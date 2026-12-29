import { BlockList, isIP } from 'node:net';

const MAPPED_PREFIX = /^::ffff:(?=\d+\.)/i;

export const normalizeIp = (address: string) => address.replace(MAPPED_PREFIX, '');

const getFamily = (address: string) => (isIP(address) === 6 ? 'ipv6' : 'ipv4');

export function isIpAllowed(ipAddress: string | null, networks: { address: string }[]) {
  if (networks.length === 0) return true;
  if (!ipAddress || !isIP(normalizeIp(ipAddress))) return false;
  const ip = normalizeIp(ipAddress);
  const allowed = new BlockList();
  for (const { address } of networks) {
    const [base = '', prefix] = address.split('/');
    if (prefix) allowed.addSubnet(base, Number(prefix), getFamily(base));
    else allowed.addAddress(base, getFamily(base));
  }
  return allowed.check(ip, getFamily(ip));
}

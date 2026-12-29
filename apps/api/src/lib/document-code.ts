import { randomInt } from 'node:crypto';
import { getStoreDate } from '@restaurant/shared';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const SUFFIX_LENGTH = 5;

export function createDocumentCode(prefix: string) {
  const day = getStoreDate().slice(2).replaceAll('-', '');
  const suffix = Array.from({ length: SUFFIX_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `${prefix}${day}-${suffix}`;
}

const NAPAS_ID = 'A000000727';
const ACCOUNT_TRANSFER = 'QRIBFTTA';
const CURRENCY_VND = '704';
const CONTENT_MAX_LENGTH = 50;
const CRC_POLYNOMIAL = 0x1021;

export interface VietQrInput {
  bin: string;
  accountNumber: string;
  amount: number;
  content: string;
}

const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`;

const toPlainText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^\w .-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, CONTENT_MAX_LENGTH);

export function calculateCrc16(text: string) {
  let crc = 0xffff;
  for (const character of text) {
    crc ^= character.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ CRC_POLYNOMIAL) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildVietQrPayload({ bin, accountNumber, amount, content }: VietQrInput) {
  const account = accountNumber.replace(/\s/g, '');
  const beneficiary = field('00', bin) + field('01', account);
  const merchant = field('00', NAPAS_ID) + field('01', beneficiary) + field('02', ACCOUNT_TRANSFER);
  const note = toPlainText(content);
  const body = [
    field('00', '01'),
    field('01', '12'),
    field('38', merchant),
    field('53', CURRENCY_VND),
    amount > 0 ? field('54', String(Math.round(amount))) : '',
    field('58', 'VN'),
    note ? field('62', field('08', note)) : '',
    '6304',
  ].join('');
  return body + calculateCrc16(body);
}

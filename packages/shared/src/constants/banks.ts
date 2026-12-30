export interface Bank {
  name: string;
  bin: string;
  aliases: string[];
}

export const BANKS: Bank[] = [
  { name: 'Vietcombank', bin: '970436', aliases: ['vcb', 'ngoai thuong'] },
  { name: 'VietinBank', bin: '970415', aliases: ['ctg', 'cong thuong'] },
  { name: 'BIDV', bin: '970418', aliases: ['dau tu va phat trien'] },
  { name: 'Agribank', bin: '970405', aliases: ['vbard', 'nong nghiep'] },
  { name: 'Techcombank', bin: '970407', aliases: ['tcb', 'ky thuong'] },
  { name: 'MB Bank', bin: '970422', aliases: ['mb', 'mbbank', 'quan doi'] },
  { name: 'ACB', bin: '970416', aliases: ['a chau'] },
  { name: 'VPBank', bin: '970432', aliases: ['vpb', 'viet nam thinh vuong'] },
  { name: 'TPBank', bin: '970423', aliases: ['tpb', 'tien phong'] },
  { name: 'Sacombank', bin: '970403', aliases: ['stb', 'sai gon thuong tin'] },
  { name: 'HDBank', bin: '970437', aliases: ['hdb'] },
  { name: 'VIB', bin: '970441', aliases: ['quoc te'] },
  { name: 'SHB', bin: '970443', aliases: ['sai gon ha noi'] },
  { name: 'Eximbank', bin: '970431', aliases: ['eib', 'xuat nhap khau'] },
  { name: 'MSB', bin: '970426', aliases: ['hang hai', 'maritime'] },
  { name: 'OCB', bin: '970448', aliases: ['phuong dong'] },
  { name: 'SeABank', bin: '970440', aliases: ['dong nam a'] },
  { name: 'LPBank', bin: '970449', aliases: ['lienvietpostbank', 'loc phat', 'lien viet'] },
  { name: 'Nam A Bank', bin: '970428', aliases: ['namabank', 'nam a'] },
  { name: 'ABBank', bin: '970425', aliases: ['an binh'] },
  { name: 'SCB', bin: '970429', aliases: ['sai gon'] },
  { name: 'PVcomBank', bin: '970412', aliases: ['dai chung'] },
];

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/gi, 'd')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();

export function findBank(bankName: string) {
  const text = normalize(bankName);
  if (!text) return null;
  return (
    BANKS.find(({ name }) => normalize(name) === text) ??
    BANKS.find(({ aliases }) => aliases.some((alias) => normalize(alias) === text)) ??
    null
  );
}

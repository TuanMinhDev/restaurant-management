import { buildVietQrPayload, calculateCrc16, findBank } from '@restaurant/shared';
import { describe, expect, it } from 'vitest';

function parseFields(text: string) {
  const fields: Record<string, string> = {};
  for (let index = 0; index < text.length;) {
    const length = Number(text.slice(index + 2, index + 4));
    fields[text.slice(index, index + 2)] = text.slice(index + 4, index + 4 + length);
    index += 4 + length;
  }
  return fields;
}

describe('mã QR chuyển khoản theo chuẩn VietQR', () => {
  it('tính mã kiểm tra CRC16 đúng với giá trị chuẩn', () => {
    expect(calculateCrc16('123456789')).toBe('29B1');
  });

  it('mã chứa đúng ngân hàng, số tài khoản, số tiền và nội dung', () => {
    const payload = buildVietQrPayload({
      bin: '970436',
      accountNumber: '0011 0012 3456',
      amount: 129_000,
      content: 'Đơn 261229-EDH5Y',
    });
    const fields = parseFields(payload);
    const merchant = parseFields(fields['38']!);
    const beneficiary = parseFields(merchant['01']!);

    expect(fields['00']).toBe('01');
    expect(fields['01']).toBe('12');
    expect(merchant['00']).toBe('A000000727');
    expect(merchant['02']).toBe('QRIBFTTA');
    expect(beneficiary).toEqual({ '00': '970436', '01': '001100123456' });
    expect(fields['53']).toBe('704');
    expect(fields['54']).toBe('129000');
    expect(fields['58']).toBe('VN');
    expect(parseFields(fields['62']!)['08']).toBe('Don 261229-EDH5Y');
    expect(fields['63']).toBe(calculateCrc16(payload.slice(0, -4)));
  });

  it('không có số tiền hoặc nội dung thì bỏ hẳn trường đó', () => {
    const fields = parseFields(buildVietQrPayload({ bin: '970422', accountNumber: '123', amount: 0, content: '' }));

    expect(fields['54']).toBeUndefined();
    expect(fields['62']).toBeUndefined();
  });

  it('nhận ra ngân hàng theo tên thường gọi, tên lạ thì không đoán', () => {
    expect(findBank('vietcombank')?.bin).toBe('970436');
    expect(findBank('Ngân hàng Quân đội')).toBeNull();
    expect(findBank('MB')?.bin).toBe('970422');
    expect(findBank('Kỹ Thương')?.bin).toBe('970407');
    expect(findBank('Ngân hàng nào đó')).toBeNull();
    expect(findBank('')).toBeNull();
  });
});

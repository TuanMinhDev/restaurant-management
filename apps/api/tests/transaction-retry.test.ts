import { describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/config/database';
import { Prisma } from '../src/generated/prisma/client';

const createConflict = () =>
  new Prisma.PrismaClientKnownRequestError('Deadlock found when trying to get lock', {
    code: 'P2034',
    clientVersion: 'test',
  });

describe('chạy lại giao dịch bị kẹt khóa', () => {
  it('chạy lại khi kẹt khóa và chỉ ghi dữ liệu một lần', async () => {
    let attempts = 0;
    await prisma.$transaction(async (tx) => {
      attempts += 1;
      await tx.position.create({ data: { name: 'Vị trí thử' } });
      if (attempts < 3) throw createConflict();
    });
    expect(attempts).toBe(3);
    expect(await prisma.position.deleteMany({ where: { name: 'Vị trí thử' } })).toEqual({ count: 1 });
  });

  it('không chạy lại với lỗi khác và dừng sau 5 lần kẹt', async () => {
    const failing = vi.fn(async () => Promise.reject(new Error('Lỗi khác')));
    await expect(prisma.$transaction(failing)).rejects.toThrow('Lỗi khác');
    expect(failing).toHaveBeenCalledTimes(1);

    const locked = vi.fn(async () => Promise.reject(createConflict()));
    await expect(prisma.$transaction(locked)).rejects.toThrow('Deadlock');
    expect(locked).toHaveBeenCalledTimes(5);
  });

  it('đọc được số liệu mới nhất sau khi chờ khóa', async () => {
    const { id } = await prisma.position.create({ data: { name: '0' } });
    const increase = () =>
      prisma.$transaction(async (tx) => {
        await tx.position.count();
        await tx.$queryRaw`SELECT id FROM positions WHERE id = ${id} FOR UPDATE`;
        const { name } = await tx.position.findUniqueOrThrow({ where: { id } });
        await tx.position.update({ where: { id }, data: { name: String(Number(name) + 1) } });
      });
    await Promise.all(Array.from({ length: 8 }, increase));
    const { name } = await prisma.position.delete({ where: { id } });
    expect(name).toBe('8');
  });
});

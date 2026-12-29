import { Prisma } from '../generated/prisma/client';

export const isUniqueViolation = (error: unknown): error is Prisma.PrismaClientKnownRequestError =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

const LOCK_CONFLICT = /P2034|deadlock|lock wait timeout|write conflict/i;

export const isLockConflict = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  LOCK_CONFLICT.test(JSON.stringify([error.code, error.meta, error.message]));

export const isUniqueViolationOn = (error: unknown, column: string) =>
  isUniqueViolation(error) && JSON.stringify([error.meta, error.message]).includes(column);

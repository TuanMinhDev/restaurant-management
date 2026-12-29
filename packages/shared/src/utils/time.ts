export const STORE_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const STORE_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getStoreTime(date = new Date()): string {
  return new Date(date.getTime() + STORE_UTC_OFFSET_MS).toISOString().slice(11, 16);
}

export function getStoreDate(date = new Date()): string {
  return new Date(date.getTime() + STORE_UTC_OFFSET_MS).toISOString().slice(0, 10);
}

export const BUSINESS_DAY_START = '04:00';

const BUSINESS_DAY_START_MS = 4 * 60 * 60 * 1000;

export const getBusinessDate = (date = new Date()) => getStoreDate(new Date(date.getTime() - BUSINESS_DAY_START_MS));

export const startOfStoreDay = (day: string) => new Date(`${day}T00:00:00+07:00`);

export const endOfStoreDay = (day: string) => new Date(`${day}T23:59:59.999+07:00`);

export function isWithinTimeRange(time: string, from: string | null, to: string | null): boolean {
  if (!from || !to || from === to) return true;
  return from < to ? time >= from && time < to : time >= from || time < to;
}

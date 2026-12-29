import { STORE_TIME_ZONE, getStoreDate, getStoreTime, toStoreDateTime } from '@restaurant/shared';

const dateTimeFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: STORE_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('vi-VN', { timeZone: STORE_TIME_ZONE, hour: '2-digit', minute: '2-digit' });

export const formatDateTime = (value: string) => dateTimeFormat.format(new Date(value));
export const formatTime = (value: string) => timeFormat.format(new Date(value));
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export const formatDay = (day: string) => day.split('-').reverse().join('/');
export const formatWeekday = (day: string) => `${WEEKDAYS[new Date(day).getUTCDay()]}, ${formatShortDay(day)}`;
export const toDateTimeInput = (value: string) => {
  const date = new Date(value);
  return `${getStoreDate(date)}T${getStoreTime(date)}`;
};
export const fromDateTimeInput = (value: string) => {
  const [day = '', time = ''] = value.split('T');
  return toStoreDateTime(day, time.slice(0, 5));
};
export const formatShortDay = (day: string) => day.split('-').slice(1).reverse().join('/');

import { BUSINESS_DAY_START, getStoreDate } from './time';

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
const DAYS_PER_WEEK = 7;

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function getWeekStart(date = getStoreDate()): string {
  const weekday = new Date(date).getUTCDay();
  return addDays(date, -((weekday + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK));
}

export const getWeekDates = (weekStart: string) =>
  Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(weekStart, index));

export function getMonthRange(month: string) {
  const [year = 0, monthNumber = 0] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(lastDay).padStart(2, '0')}` };
}

export function countDaysWithin(startDate: string, endDate: string, from: string, to: string) {
  const start = startDate > from ? startDate : from;
  const end = endDate < to ? endDate : to;
  return start > end ? 0 : (Date.parse(end) - Date.parse(start)) / DAY_MS + 1;
}

export const toStoreDateTime = (date: string, time: string) => new Date(`${date}T${time}:00+07:00`);

export const toBusinessDateTime = (date: string, time: string) =>
  toStoreDateTime(time < BUSINESS_DAY_START ? addDays(date, 1) : date, time);

export function getShiftRange(date: string, startTime: string, endTime: string) {
  const endDate = endTime > startTime ? date : addDays(date, 1);
  return { startsAt: toStoreDateTime(date, startTime), endsAt: toStoreDateTime(endDate, endTime) };
}

export function getShiftMoment(shift: { date: string; startTime: string; endTime: string }, time: string) {
  const { startsAt, endsAt } = getShiftRange(shift.date, shift.startTime, shift.endTime);
  const getDistance = (moment: Date) =>
    Math.max(startsAt.getTime() - moment.getTime(), moment.getTime() - endsAt.getTime(), 0);
  const sameDay = toStoreDateTime(shift.date, time);
  const nextDay = toStoreDateTime(addDays(shift.date, 1), time);
  return getDistance(nextDay) < getDistance(sameDay) ? nextDay : sameDay;
}

const toMinute = (moment: Date) => Math.floor(moment.getTime() / MINUTE_MS);

export const diffMinutes = (from: Date, to: Date) => toMinute(to) - toMinute(from);

export function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0 && rest) return `${rest} phút`;
  return rest ? `${hours}h${String(rest).padStart(2, '0')}` : `${hours}h`;
}

import { getStoreDate, getStoreTime } from '@restaurant/shared';

export const formatStoreDateTime = (date: Date) =>
  `${getStoreTime(date)} ngày ${getStoreDate(date).split('-').reverse().join('/')}`;

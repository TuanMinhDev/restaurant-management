import { FORECAST_WEEKS, addDays } from '@restaurant/shared';

const DAYS_PER_WEEK = 7;

export type DailyQuantities = Map<string, number>;

export function forecastQuantity(history: DailyQuantities, date: string, firstDate: string | null, lastDate: string) {
  if (!firstDate) return 0;
  let weighted = 0;
  let weights = 0;
  let sampleDate = addDays(date, -DAYS_PER_WEEK);
  for (let samples = 0; samples < FORECAST_WEEKS && sampleDate >= firstDate;) {
    if (sampleDate <= lastDate) {
      const weight = FORECAST_WEEKS - samples;
      weighted += (history.get(sampleDate) ?? 0) * weight;
      weights += weight;
      samples += 1;
    }
    sampleDate = addDays(sampleDate, -DAYS_PER_WEEK);
  }
  return weights ? weighted / weights : 0;
}

export function measureAccuracy(pairs: { expected: number; actual: number }[]) {
  const actual = pairs.reduce((sum, pair) => sum + pair.actual, 0);
  if (!actual) return null;
  const error = pairs.reduce((sum, pair) => sum + Math.abs(pair.actual - pair.expected), 0);
  return Math.max(0, 1 - error / actual);
}

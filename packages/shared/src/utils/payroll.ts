import { type PayType, STANDARD_SHIFT_HOURS } from '../constants/payroll';

interface PayRate {
  payType: PayType;
  baseRate: number;
  standardShifts: number;
}

interface PayInput extends PayRate {
  overtimePercent: number;
  workedShifts: number;
  workedMinutes: number;
  paidLeaveDays: number;
  overtimeMinutes: number;
}

export function getHourlyRate({ payType, baseRate, standardShifts }: PayRate) {
  if (payType === 'HOURLY') return baseRate;
  const shiftRate = payType === 'SHIFT' ? baseRate : baseRate / standardShifts;
  return shiftRate / STANDARD_SHIFT_HOURS;
}

function getBasePay({ payType, baseRate, standardShifts, workedShifts, workedMinutes, paidLeaveDays }: PayInput) {
  if (payType === 'HOURLY') return (baseRate * workedMinutes) / 60;
  if (payType === 'SHIFT') return baseRate * workedShifts;
  return (baseRate * Math.min(workedShifts + paidLeaveDays, standardShifts)) / standardShifts;
}

export const calculatePay = (input: PayInput) => ({
  basePay: Math.round(getBasePay(input)),
  overtimePay: Math.round((getHourlyRate(input) * input.overtimeMinutes * input.overtimePercent) / 6000),
});

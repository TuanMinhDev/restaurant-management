import { KPI_GRADES, KPI_GRADE_RULES, KPI_METRIC_INFO, type KpiGrade, type KpiMetric } from '../constants/performance';

const FULL_SCORE = 100;

const roundScore = (value: number) => Math.round(value * 100) / 100;

export function scoreCriterion(metric: KpiMetric, target: number, actual: number | null) {
  if (actual === null) return null;
  if (KPI_METRIC_INFO[metric].isLowerBetter) {
    if (actual <= target) return FULL_SCORE;
    return roundScore((target / actual) * FULL_SCORE);
  }
  if (target <= 0) return FULL_SCORE;
  return roundScore(Math.min(actual / target, 1) * FULL_SCORE);
}

export function getTotalScore(items: { weight: number; score: number | null }[]) {
  const scored = items.filter((item): item is { weight: number; score: number } => item.score !== null);
  const weight = scored.reduce((sum, item) => sum + item.weight, 0);
  if (weight === 0) return null;
  return roundScore(scored.reduce((sum, item) => sum + item.score * item.weight, 0) / weight);
}

export const getKpiGrade = (score: number): KpiGrade =>
  KPI_GRADES.find((grade) => score >= KPI_GRADE_RULES[grade].minScore) ?? 'D';

export const getKpiBonus = (score: number | null, bonusAmount: number) =>
  score === null ? 0 : Math.round((bonusAmount * KPI_GRADE_RULES[getKpiGrade(score)].bonusPercent) / 100);

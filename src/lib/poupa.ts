export type GoalFrequency = "weekly" | "monthly" | "yearly";
export type ChallengeType = "none" | "ascending_52" | "descending_52";

export interface PoupaGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  frequency: GoalFrequency;
  challenge_type: ChallengeType;
  start_date: string;
  target_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PoupaDeposit {
  id: string;
  goal_id: string;
  user_id: string;
  amount: number;
  deposited_at: string;
  note: string | null;
  created_at: string;
}

export interface ChallengeWeek {
  weekNumber: number;
  suggestedAmount: number;
  cumulativeSuggested: number;
  weekStartDate: string;
}

export interface GoalProgress {
  totalDeposited: number;
  remainingAmount: number;
  progressPercent: number;
  depositCount: number;
  isCompleted: boolean;
  currentWeek: number | null;
  currentWeekSuggested: number | null;
  suggestedToDate: number | null;
  differenceFromSuggested: number | null;
}

export const CHALLENGE_52_TOTAL = 1378;

export const FREQUENCY_LABELS: Record<GoalFrequency, string> = {
  weekly: "Semanal",
  monthly: "Mensal",
  yearly: "Anual",
};

export const CHALLENGE_LABELS: Record<ChallengeType, string> = {
  none: "Objetivo livre",
  ascending_52: "Desafio 52 semanas (crescente)",
  descending_52: "Desafio 52 semanas (decrescente)",
};

const eurFormatter = new Intl.NumberFormat("pt-PT", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("pt-PT", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("pt-PT", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function formatEUR(value: number): string {
  return eurFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatDatePT(dateStr: string | null | undefined, compact = false): string {
  if (!dateStr) return "—";
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return compact ? shortDateFormatter.format(parsed) : dateFormatter.format(parsed);
}

export function parseLocalDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const d = new Date(year, month, day);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getTodayISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parsePositiveAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, "").replace(",", ".");
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100) / 100;
}

export function get52WeekSchedule(
  challengeType: Exclude<ChallengeType, "none">,
  startDate: string,
): ChallengeWeek[] {
  const baseDate = parseLocalDate(startDate) ?? new Date();
  const weeks: ChallengeWeek[] = [];
  let cumulative = 0;

  for (let week = 1; week <= 52; week++) {
    const suggestedAmount = challengeType === "ascending_52" ? week : 53 - week;
    cumulative += suggestedAmount;
    const weekDate = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + (week - 1) * 7);
    const y = weekDate.getFullYear();
    const m = String(weekDate.getMonth() + 1).padStart(2, "0");
    const d = String(weekDate.getDate()).padStart(2, "0");
    weeks.push({
      weekNumber: week,
      suggestedAmount,
      cumulativeSuggested: cumulative,
      weekStartDate: `${y}-${m}-${d}`,
    });
  }

  return weeks;
}

export function getCurrentChallengeWeek(startDate: string, today: Date = new Date()): number {
  const start = parseLocalDate(startDate);
  if (!start) return 1;
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffDays = Math.floor((todayMid.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 1;
  const week = Math.floor(diffDays / 7) + 1;
  return Math.min(52, Math.max(1, week));
}

export function computeGoalProgress(
  goal: Pick<PoupaGoal, "target_amount" | "challenge_type" | "start_date">,
  deposits: Pick<PoupaDeposit, "amount">[],
  today: Date = new Date(),
): GoalProgress {
  const totalDeposited =
    Math.round(deposits.reduce((sum, d) => sum + (Number(d.amount) || 0), 0) * 100) / 100;
  const target = Math.max(0, Number(goal.target_amount) || 0);
  const remainingAmount = Math.max(0, Math.round((target - totalDeposited) * 100) / 100);
  const progressPercent = target > 0 ? Math.min(100, Math.round((totalDeposited / target) * 1000) / 10) : 0;
  const isCompleted = target > 0 && totalDeposited >= target;

  if (goal.challenge_type === "none") {
    return {
      totalDeposited,
      remainingAmount,
      progressPercent,
      depositCount: deposits.length,
      isCompleted,
      currentWeek: null,
      currentWeekSuggested: null,
      suggestedToDate: null,
      differenceFromSuggested: null,
    };
  }

  const schedule = get52WeekSchedule(goal.challenge_type, goal.start_date);
  const currentWeek = getCurrentChallengeWeek(goal.start_date, today);
  const weekEntry = schedule[currentWeek - 1];
  const currentWeekSuggested = weekEntry?.suggestedAmount ?? 0;
  const suggestedToDate = weekEntry?.cumulativeSuggested ?? 0;
  const differenceFromSuggested = Math.round((totalDeposited - suggestedToDate) * 100) / 100;

  return {
    totalDeposited,
    remainingAmount,
    progressPercent,
    depositCount: deposits.length,
    isCompleted,
    currentWeek,
    currentWeekSuggested,
    suggestedToDate,
    differenceFromSuggested,
  };
}
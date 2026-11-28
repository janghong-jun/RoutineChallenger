import { ExpHistory, Routine, RoutineRecord } from '@routine-challenger/types';
import { addCalendarDays, filterRoutinesForDate } from './routineScheduler';

export type StatsPeriod = 'week' | 'month' | 'year' | 'all';

export interface PeriodRange {
  start: string;
  end: string;
}

export interface DailyActivityCell {
  date: string;
  scheduled: number;
  completed: number;
  rate: number;
  expNet: number;
}

export interface PeriodSummary {
  successRate: number;
  totalScheduled: number;
  totalCompleted: number;
  expGained: number;
  expLost: number;
  expNet: number;
  activeDays: number;
}

export function getStatsPeriodRange(
  period: StatsPeriod,
  anchorDate: string,
  earliestDate?: string,
): PeriodRange {
  if (period === 'week') {
    return { start: addCalendarDays(anchorDate, -6), end: anchorDate };
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(anchorDate);
  if (!match) {
    return { start: anchorDate, end: anchorDate };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);

  if (period === 'month') {
    const start = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { start, end: monthEnd < anchorDate ? monthEnd : anchorDate };
  }

  if (period === 'year') {
    const start = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;
    return { start, end: yearEnd < anchorDate ? yearEnd : anchorDate };
  }

  const start = earliestDate && earliestDate < anchorDate ? earliestDate : anchorDate;
  return { start, end: anchorDate };
}

export function enumerateDateRange(range: PeriodRange): string[] {
  const dates: string[] = [];
  let date = range.start;

  while (date <= range.end) {
    dates.push(date);
    const next = addCalendarDays(date, 1);
    if (next <= date) break;
    date = next;
  }

  return dates;
}

export function buildDailyActivitySeries(
  routines: Routine[],
  records: RoutineRecord[],
  expHistory: ExpHistory[],
  range: PeriodRange,
): DailyActivityCell[] {
  const recordMap = new Map(records.map(record => [record.id, record]));
  const expByDate = new Map<string, number>();

  expHistory.forEach(item => {
    expByDate.set(item.date, (expByDate.get(item.date) ?? 0) + item.amount);
  });

  return enumerateDateRange(range).map(date => {
    const scheduledRoutines = filterRoutinesForDate(routines, date);
    const completed = scheduledRoutines.filter(routine =>
      recordMap.get(`${routine.id}_${date}`)?.completed,
    ).length;
    const scheduled = scheduledRoutines.length;

    return {
      date,
      scheduled,
      completed,
      rate: scheduled > 0 ? Math.round((completed / scheduled) * 100) : -1,
      expNet: expByDate.get(date) ?? 0,
    };
  });
}

export function summarizeActivitySeries(cells: DailyActivityCell[]): PeriodSummary {
  const scheduledDays = cells.filter(cell => cell.scheduled > 0);
  const totalScheduled = scheduledDays.reduce((sum, cell) => sum + cell.scheduled, 0);
  const totalCompleted = scheduledDays.reduce((sum, cell) => sum + cell.completed, 0);
  const expGained = cells.reduce((sum, cell) => sum + Math.max(0, cell.expNet), 0);
  const expLost = cells.reduce((sum, cell) => sum + Math.abs(Math.min(0, cell.expNet)), 0);
  const expNet = cells.reduce((sum, cell) => sum + cell.expNet, 0);

  return {
    successRate:
      totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0,
    totalScheduled,
    totalCompleted,
    expGained,
    expLost,
    expNet,
    activeDays: cells.filter(cell => cell.completed > 0).length,
  };
}

export interface MonthlyActivitySummary {
  month: string;
  scheduled: number;
  completed: number;
  rate: number;
}

export interface YearlyMonthlyActivitySummary {
  month: string;
  scheduled: number;
  completed: number;
  rate: number | null;
}

export function summarizeActivityByMonth(cells: DailyActivityCell[]): MonthlyActivitySummary[] {
  const buckets = new Map<string, { scheduled: number; completed: number }>();

  cells.forEach(cell => {
    if (cell.scheduled <= 0) return;
    const month = cell.date.slice(0, 7);
    const current = buckets.get(month) ?? { scheduled: 0, completed: 0 };
    current.scheduled += cell.scheduled;
    current.completed += cell.completed;
    buckets.set(month, current);
  });

  return [...buckets.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([month, totals]) => ({
      month,
      scheduled: totals.scheduled,
      completed: totals.completed,
      rate: Math.round((totals.completed / totals.scheduled) * 100),
    }));
}

export function summarizeActivityByMonthForYear(
  cells: DailyActivityCell[],
  year: number,
): YearlyMonthlyActivitySummary[] {
  const buckets = new Map<string, { scheduled: number; completed: number }>();

  cells.forEach(cell => {
    if (!cell.date.startsWith(`${year}-`)) return;

    const month = cell.date.slice(0, 7);
    const current = buckets.get(month) ?? { scheduled: 0, completed: 0 };
    current.scheduled += cell.scheduled;
    current.completed += cell.completed;
    buckets.set(month, current);
  });

  return Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, '0')}`;
    const totals = buckets.get(month) ?? { scheduled: 0, completed: 0 };

    return {
      month,
      ...totals,
      rate:
        totals.scheduled > 0
          ? Math.round((totals.completed / totals.scheduled) * 100)
          : null,
    };
  });
}

export function findEarliestRoutineDate(routines: Routine[]): string | undefined {
  const active = routines.filter(routine => routine.status !== 'DELETED');
  if (active.length === 0) return undefined;

  return active.reduce((earliest, routine) =>
    routine.startDate < earliest ? routine.startDate : earliest,
  active[0]!.startDate);
}
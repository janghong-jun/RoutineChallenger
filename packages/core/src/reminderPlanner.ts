import { Routine, RoutineRecord } from '@routine-challenger/types';
import { filterRoutinesForDate } from './routineScheduler';

export interface PendingRoutineReminder {
  routineId: string;
  title: string;
}

/**
 * 해당 날짜 예정이지만 아직 완료하지 않은 루틴 목록.
 */
export function listPendingRoutinesForDate(
  routines: Routine[],
  records: RoutineRecord[],
  date: string,
): PendingRoutineReminder[] {
  const completedIds = new Set(
    records.filter(record => record.date === date && record.completed).map(record => record.id),
  );

  return filterRoutinesForDate(routines, date)
    .filter(routine => !completedIds.has(`${routine.id}_${date}`))
    .map(routine => ({
      routineId: routine.id,
      title: routine.title,
    }));
}

export function buildPendingRoutinesMessage(pendingCount: number): string {
  if (pendingCount <= 0) return '';
  return `오늘 미완료 루틴 ${pendingCount}개가 남아 있습니다.`;
}
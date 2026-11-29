import { Routine, RoutineRecord } from '@routine-challenger/types';
import { filterRoutinesForDate } from './routineScheduler';
import { getKoreaTimeParts } from './koreaTime';

export type ReminderSlot = '23:00' | '23:30';

export interface PendingRoutineReminder {
  routineId: string;
  title: string;
}

const SLOT_WINDOWS: Record<ReminderSlot, { minuteFrom: number; minuteTo: number }> = {
  '23:00': { minuteFrom: 0, minuteTo: 4 },
  '23:30': { minuteFrom: 30, minuteTo: 34 },
};

/**
 * 오늘 예정이지만 아직 완료하지 않은 루틴 목록.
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

export function getDueReminderSlot(
  now: Date = new Date(),
): { slot: ReminderSlot; date: string } | null {
  const { date, hour, minute } = getKoreaTimeParts(now);
  if (hour !== 23) return null;

  const slots = Object.keys(SLOT_WINDOWS) as ReminderSlot[];
  for (const slot of slots) {
    const window = SLOT_WINDOWS[slot];
    if (minute >= window.minuteFrom && minute <= window.minuteTo) {
      return { slot, date };
    }
  }

  return null;
}

/** 개발·검증용: `NEXT_PUBLIC_REMINDER_TEST=12:26` — 당일 그 시각 이후~자정 전까지 대상 */
export function getDueTestReminderSlot(
  testTime: string,
  now: Date = new Date(),
): { slot: ReminderSlot; date: string } | null {
  const parts = testTime.trim().split(':');
  if (parts.length !== 2) return null;

  const hour = Number(parts[0]);
  const minuteStart = Number(parts[1]);
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minuteStart) ||
    hour < 0 ||
    hour > 23 ||
    minuteStart < 0 ||
    minuteStart > 59
  ) {
    return null;
  }

  const { date, hour: curHour, minute: curMinute } = getKoreaTimeParts(now);
  const nowTotal = curHour * 60 + curMinute;
  const testTotal = hour * 60 + minuteStart;
  if (nowTotal < testTotal) return null;

  return { slot: '23:00', date };
}

export function reminderTestStorageKey(date: string, testTime: string): string {
  return `rc_reminder_test_${date}_${testTime.replace(':', '')}`;
}

export function buildReminderMessage(slot: ReminderSlot, pendingCount: number): string {
  if (pendingCount <= 0) return '';
  if (slot === '23:00') {
    return `오늘 미완료 루틴 ${pendingCount}개가 남아 있습니다.`;
  }
  return `자정 전 재확인: 미완료 루틴 ${pendingCount}개가 아직 있습니다.`;
}

export function reminderStorageKey(date: string, slot: ReminderSlot): string {
  return `rc_reminder_${date}_${slot}`;
}
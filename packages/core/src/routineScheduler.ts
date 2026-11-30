import { DayOfWeek, Routine, RoutineFrequency } from '@routine-challenger/types';

export const ROUTINE_WEEKDAY_DAYS: DayOfWeek[] = [1, 2, 3, 4, 5];
export const ROUTINE_WEEKEND_DAYS: DayOfWeek[] = [0, 6];
export const ROUTINE_ALL_DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

export function buildTargetDaysForFrequency(
  frequencyType: RoutineFrequency,
  selectedDays: DayOfWeek[]
): DayOfWeek[] {
  switch (frequencyType) {
    case 'DAILY':
      return [...ROUTINE_ALL_DAYS];
    case 'WEEKDAYS':
      return [...ROUTINE_WEEKDAY_DAYS];
    case 'WEEKENDS':
      return [...ROUTINE_WEEKEND_DAYS];
    case 'WEEKLY_DAYS':
      return [...selectedDays];
    default: {
      const _exhaustive: never = frequencyType;
      return _exhaustive;
    }
  }
}

/**
 * 달력 날짜를 UTC 기준으로 이동한다. 한국은 서머타임이 없어 일자 경계가 밀리지 않는다.
 */
export function addCalendarDays(dateString: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return dateString;

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return dateString;

  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * YYYY-MM-DD 날짜 문자열로부터 요일(0: 일요일 ~ 6: 토요일) 반환
 */
export function getDayOfWeekFromDateString(dateString: string): DayOfWeek {
  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) return 0;
  // 월은 0-indexed
  const date = new Date(year, month - 1, day);
  return date.getDay() as DayOfWeek;
}

/**
 * 특정 날짜에 해당 루틴이 실천 대상인지 판별
 */
export function isRoutineScheduledForDate(
  routine: Routine,
  dateString: string,
  includePaused = false
): boolean {
  // 1. 활성 상태가 아니면 제외
  if (routine.status !== 'ACTIVE') {
    return false;
  }

  // 2. 날짜별 일시중지는 해당 날짜의 집계에만 영향을 준다.
  if (!includePaused && routine.pausedDates?.includes(dateString)) {
    return false;
  }

  if (routine.deletedFromDate && dateString >= routine.deletedFromDate) {
    return false;
  }

  // 3. 시작일 이전이면 제외
  if (dateString < routine.startDate) {
    return false;
  }

  // 4. 종료일이 존재하고 종료일 이후이면 제외
  if (routine.endDate && dateString > routine.endDate) {
    return false;
  }

  // 5. 반복 주기(매일 or 특정 요일) 확인
  const dayOfWeek = getDayOfWeekFromDateString(dateString);

  if (routine.frequencyType === 'DAILY') {
    return true;
  }

  if (routine.frequencyType === 'WEEKDAYS') {
    return ROUTINE_WEEKDAY_DAYS.includes(dayOfWeek);
  }

  if (routine.frequencyType === 'WEEKENDS') {
    return ROUTINE_WEEKEND_DAYS.includes(dayOfWeek);
  }

  if (routine.frequencyType === 'WEEKLY_DAYS') {
    return routine.targetDaysOfWeek.includes(dayOfWeek);
  }

  return false;
}

/**
 * 특정 날짜에 실천 대상인 루틴 목록 필터링
 */
export function filterRoutinesForDate(
  routines: Routine[],
  dateString: string,
  includePaused = false
): Routine[] {
  return routines.filter(routine => isRoutineScheduledForDate(routine, dateString, includePaused));
}

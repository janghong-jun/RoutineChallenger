import { getKoreaTimeParts } from '@routine-challenger/core';
import { isValidReminderTime } from '@/lib/localNotifications';

const FIRED_STORAGE_KEY = 'rc_web_toast_reminder_fired';

export function formatKoreaClockTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function readFiredWebReminders(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};

  try {
    const raw = window.localStorage.getItem(FIRED_STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};

    const result: Record<string, string[]> = {};
    for (const [date, times] of Object.entries(parsed)) {
      if (!Array.isArray(times)) continue;
      const valid = times.filter(
        (time): time is string => typeof time === 'string' && isValidReminderTime(time)
      );
      if (valid.length > 0) result[date] = valid;
    }
    return result;
  } catch (error) {
    console.error('웹 토스트 알림 발송 기록을 읽지 못했습니다.', error);
    return {};
  }
}

export function markWebReminderFired(date: string, time: string): void {
  if (typeof window === 'undefined' || !isValidReminderTime(time)) return;

  try {
    const fired = readFiredWebReminders();
    const nextForDate = new Set(fired[date] ?? []);
    nextForDate.add(time);
    fired[date] = [...nextForDate];

    const today = getKoreaTimeParts().date;
    for (const key of Object.keys(fired)) {
      if (key < today) delete fired[key];
    }

    window.localStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(fired));
  } catch (error) {
    console.error('웹 토스트 알림 발송 기록을 저장하지 못했습니다.', error);
  }
}

/**
 * 현재 한국 시각(HH:mm)에 맞는 알림 시간 중 아직 오늘 발송하지 않은 항목.
 */
export function getDueWebReminderTimes(
  times: string[],
  now: Date = new Date()
): { date: string; dueTimes: string[] } {
  const { date, hour, minute } = getKoreaTimeParts(now);
  const nowTime = formatKoreaClockTime(hour, minute);
  if (!times.includes(nowTime)) {
    return { date, dueTimes: [] };
  }

  const fired = new Set(readFiredWebReminders()[date] ?? []);
  if (fired.has(nowTime)) {
    return { date, dueTimes: [] };
  }

  return { date, dueTimes: [nowTime] };
}

export function msUntilNextKoreaMinute(now: Date = new Date()): number {
  const { second } = (() => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
      second: 'numeric',
    }).formatToParts(now);
    const value = parts.find(part => part.type === 'second')?.value;
    return { second: Number(value ?? '0') };
  })();

  return Math.max(1_000, (60 - second) * 1_000 + 500);
}

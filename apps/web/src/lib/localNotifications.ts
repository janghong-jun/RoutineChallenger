import { LocalNotifications } from '@capacitor/local-notifications';
import type { PermissionState } from '@capacitor/core';
import type {
  LocalNotificationDescriptor,
  LocalNotificationSchema,
} from '@capacitor/local-notifications';

export const DEFAULT_REMINDER_TIME = '21:00';
export const LEGACY_ROUTINE_REMINDER_NOTIFICATION_ID = 840001;
export const ROUTINE_REMINDER_NOTIFICATION_ID_BASE = 841000;
export const TEST_NOTIFICATION_ID = 840002;
export const ROUTINE_REMINDER_KIND = 'routine-reminder';
export const TEST_NOTIFICATION_KIND = 'notification-test';
export const PENDING_NOTIFICATION_OPEN_KEY = 'rc_pending_local_notification_open';
export const ROUTINE_CHANNEL_ID = 'routine-reminders';

const PREFERENCES_KEY = 'rc_local_notification_preferences';
const MINUTES_PER_DAY = 24 * 60;

export interface NotificationPreferences {
  enabled: boolean;
  times: string[];
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: false,
  times: [DEFAULT_REMINDER_TIME],
};

let routineReminderQueue: Promise<void> = Promise.resolve();

async function ensureNotificationChannel(): Promise<void> {
  try {
    await LocalNotifications.createChannel({
      id: ROUTINE_CHANNEL_ID,
      name: '루틴 알림',
      description: '미완료 루틴 리마인더 알림',
      importance: 5,
      visibility: 1,
      sound: 'default',
      vibration: true,
    });
  } catch (error) {
    console.error('알림 채널을 생성하지 못했습니다.', error);
  }
}

export function isValidReminderTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isValidReminderTimes(values: string[]): boolean {
  return (
    values.length > 0 && values.every(isValidReminderTime) && new Set(values).size === values.length
  );
}

export function getNextAvailableReminderTime(times: string[]): string | null {
  const occupied = new Set(times);
  const latestMinute = times.reduce((latest, time) => {
    const [hour, minute] = time.split(':').map(Number);
    return Math.max(latest, hour * 60 + minute);
  }, -1);

  for (let offset = 60; offset < MINUTES_PER_DAY + 60; offset += 1) {
    const minuteOfDay = (latestMinute + offset) % MINUTES_PER_DAY;
    const hour = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
    const minute = String(minuteOfDay % 60).padStart(2, '0');
    const candidate = `${hour}:${minute}`;
    if (!occupied.has(candidate)) return candidate;
  }

  return null;
}

export function readNotificationPreferences(): NotificationPreferences {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_PREFERENCES;

  try {
    const saved = window.localStorage.getItem(PREFERENCES_KEY);
    if (!saved) return DEFAULT_NOTIFICATION_PREFERENCES;

    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('enabled' in parsed) ||
      typeof parsed.enabled !== 'boolean'
    ) {
      console.warn('알림 설정 데이터가 올바르지 않아 기본 설정을 사용합니다.');
      return DEFAULT_NOTIFICATION_PREFERENCES;
    }

    const times =
      'times' in parsed && Array.isArray(parsed.times)
        ? parsed.times
        : 'time' in parsed && typeof parsed.time === 'string'
          ? [parsed.time]
          : null;
    if (
      times === null ||
      !times.every((time): time is string => typeof time === 'string') ||
      !isValidReminderTimes(times)
    ) {
      console.warn('알림 설정 데이터가 올바르지 않아 기본 설정을 사용합니다.');
      return DEFAULT_NOTIFICATION_PREFERENCES;
    }

    return { enabled: parsed.enabled, times };
  } catch (error) {
    console.error('알림 설정을 읽지 못했습니다.', error);
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export function saveNotificationPreferences(preferences: NotificationPreferences): void {
  if (!isValidReminderTimes(preferences.times)) {
    throw new Error('알림 시간은 하나 이상이며 서로 다른 HH:mm 형식이어야 합니다.');
  }

  window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

export async function checkNotificationPermission(): Promise<PermissionState> {
  const { display } = await LocalNotifications.checkPermissions();
  return display;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  const current = await checkNotificationPermission();
  if (current === 'granted') return current;

  const { display } = await LocalNotifications.requestPermissions();
  return display;
}

export async function checkExactAlarmPermission(): Promise<PermissionState> {
  const { exact_alarm } = await LocalNotifications.checkExactNotificationSetting();
  return exact_alarm;
}

export function isNotificationLaunchData(data: unknown): boolean {
  if (typeof data !== 'object' || data === null || !('kind' in data)) return false;
  return data.kind === ROUTINE_REMINDER_KIND || data.kind === TEST_NOTIFICATION_KIND;
}

async function cancelNotifications(ids: number[]): Promise<void> {
  const { notifications } = await LocalNotifications.getPending();
  const pending = notifications.filter(notification => ids.includes(notification.id));
  if (pending.length === 0) return;

  const descriptors: LocalNotificationDescriptor[] = pending.map(({ id }) => ({ id }));
  await LocalNotifications.cancel({ notifications: descriptors });
}

async function cancelRoutineReminderNotifications(): Promise<void> {
  const { notifications } = await LocalNotifications.getPending();
  const lastReminderId = ROUTINE_REMINDER_NOTIFICATION_ID_BASE + MINUTES_PER_DAY - 1;
  const pending = notifications.filter(
    ({ id }) =>
      id === LEGACY_ROUTINE_REMINDER_NOTIFICATION_ID ||
      (id >= ROUTINE_REMINDER_NOTIFICATION_ID_BASE && id <= lastReminderId)
  );
  if (pending.length === 0) return;

  const descriptors: LocalNotificationDescriptor[] = pending.map(({ id }) => ({ id }));
  await LocalNotifications.cancel({ notifications: descriptors });
}

async function reconcileRoutineReminder(
  hasPendingRoutines: boolean,
  times: string[],
  pendingCount: number
): Promise<boolean> {
  await cancelRoutineReminderNotifications();
  if (!hasPendingRoutines) return false;

  if (!isValidReminderTimes(times)) {
    throw new Error('알림 시간은 하나 이상이며 서로 다른 HH:mm 형식이어야 합니다.');
  }

  await ensureNotificationChannel();

  const notifications = times.map(time => {
    const [hour, minute] = time.split(':').map(Number);
    return {
      id: ROUTINE_REMINDER_NOTIFICATION_ID_BASE + hour * 60 + minute,
      title: '오늘의 루틴 알림',
      body: `완료하지 않은 루틴 ${pendingCount}개가 남아 있습니다.`,
      schedule: {
        on: { hour, minute },
        allowWhileIdle: true,
      },
      channelId: ROUTINE_CHANNEL_ID,
      extra: { kind: ROUTINE_REMINDER_KIND },
    } satisfies LocalNotificationSchema;
  });

  try {
    await LocalNotifications.schedule({ notifications });
  } catch (error) {
    console.warn('정확한 루틴 알림 예약 실패, 일반 알람으로 재시도합니다.', error);
    const fallbackNotifications = notifications.map(n => ({
      ...n,
      schedule: {
        on: n.schedule.on,
        allowWhileIdle: false,
      },
    }));
    await LocalNotifications.schedule({ notifications: fallbackNotifications });
  }

  console.info('미완료 루틴 알림을 매일 예약했습니다.', { times, pendingCount });
  return true;
}

export function syncRoutineReminder(
  hasPendingRoutines: boolean,
  times: string[],
  pendingCount: number
): Promise<boolean> {
  const operation = routineReminderQueue.then(() =>
    reconcileRoutineReminder(hasPendingRoutines, times, pendingCount)
  );
  routineReminderQueue = operation.then(
    () => undefined,
    error => {
      console.error('미완료 루틴 알림 예약 상태를 갱신하지 못했습니다.', error);
    }
  );
  return operation;
}

export async function scheduleTestNotification(): Promise<void> {
  await ensureNotificationChannel();
  const notification: LocalNotificationSchema = {
    id: TEST_NOTIFICATION_ID,
    title: 'RoutineChallenger 테스트 알림',
    body: '알림을 눌러 앱이 정상적으로 실행되는지 확인하세요.',
    schedule: { at: new Date(Date.now() + 5_000), allowWhileIdle: true },
    channelId: ROUTINE_CHANNEL_ID,
    extra: { kind: TEST_NOTIFICATION_KIND },
  };

  await cancelNotifications([TEST_NOTIFICATION_ID]);
  try {
    await LocalNotifications.schedule({ notifications: [notification] });
  } catch (error) {
    console.warn('정확한 테스트 알람 예약 실패, 일반 알람으로 재시도합니다.', error);
    const fallbackNotification: LocalNotificationSchema = {
      ...notification,
      schedule: {
        at: notification.schedule?.at ?? new Date(Date.now() + 5_000),
        allowWhileIdle: false,
      },
    };
    await LocalNotifications.schedule({ notifications: [fallbackNotification] });
  }
  console.info('테스트 알림을 5초 뒤에 예약했습니다.');
}

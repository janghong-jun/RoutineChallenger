'use client';

import { useEffect, useRef } from 'react';
import { buildPendingRoutinesMessage, listPendingRoutinesForDate } from '@routine-challenger/core';
import { useAppSelector } from '@routine-challenger/store';
import type { NotificationPreferences } from '@/lib/localNotifications';
import {
  getDueWebReminderTimes,
  markWebReminderFired,
  msUntilNextKoreaMinute,
} from '@/lib/webToastReminders';
import type { PendingRoutineToastPayload } from '@/hooks/usePendingRoutineToast';

interface UseWebRoutineReminderToastOptions {
  enabled: boolean;
  preferences: NotificationPreferences;
  onRemind: (payload: PendingRoutineToastPayload) => void;
}

/**
 * 웹: 탭이 열려 있는 동안 설정한 시각(한국 시간)에 미완료 루틴이 있으면 토스트를 띄운다.
 */
export function useWebRoutineReminderToast({
  enabled,
  preferences,
  onRemind,
}: UseWebRoutineReminderToastOptions): void {
  const { todayDate, selectedDate } = useAppSelector(state => state.date);
  const routines = useAppSelector(state => state.routine.routines);
  const recordsMap = useAppSelector(state => state.record.recordsMap);
  const isDataInitialized = useAppSelector(state => state.user.isInitialized);
  const onRemindRef = useRef(onRemind);

  useEffect(() => {
    onRemindRef.current = onRemind;
  }, [onRemind]);

  useEffect(() => {
    if (!enabled || !preferences.enabled || !isDataInitialized) return;

    let disposed = false;
    let timer: number | null = null;

    const tick = () => {
      if (disposed) return;

      if (selectedDate !== todayDate) {
        scheduleNext();
        return;
      }

      const { date, dueTimes } = getDueWebReminderTimes(preferences.times);
      if (dueTimes.length === 0) {
        scheduleNext();
        return;
      }

      const records = Object.values(recordsMap);
      const pending = listPendingRoutinesForDate(routines, records, todayDate);
      if (pending.length === 0) {
        for (const time of dueTimes) {
          markWebReminderFired(date, time);
        }
        scheduleNext();
        return;
      }

      for (const time of dueTimes) {
        markWebReminderFired(date, time);
      }

      onRemindRef.current({
        message: buildPendingRoutinesMessage(pending.length),
        routineTitles: pending.map(item => item.title),
      });
      scheduleNext();
    };

    const scheduleNext = () => {
      if (disposed) return;
      timer = window.setTimeout(tick, msUntilNextKoreaMinute());
    };

    tick();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    enabled,
    isDataInitialized,
    preferences.enabled,
    preferences.times,
    recordsMap,
    routines,
    selectedDate,
    todayDate,
  ]);
}

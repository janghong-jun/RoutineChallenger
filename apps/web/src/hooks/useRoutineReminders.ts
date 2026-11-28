'use client';

import { useEffect, useRef } from 'react';
import { useAppSelector } from '@routine-challenger/store';
import {
  buildReminderMessage,
  getDueReminderSlot,
  listPendingRoutinesForDate,
  reminderStorageKey,
} from '@routine-challenger/core';

export interface RoutineReminderPayload {
  message: string;
  routineTitles: string[];
}

const POLL_MS = 30_000;

export function useRoutineReminders(onReminder: (payload: RoutineReminderPayload) => void) {
  const { todayDate, selectedDate } = useAppSelector(state => state.date);
  const routines = useAppSelector(state => state.routine.routines);
  const recordsMap = useAppSelector(state => state.record.recordsMap);
  const onReminderRef = useRef(onReminder);

  useEffect(() => {
    onReminderRef.current = onReminder;
  }, [onReminder]);

  useEffect(() => {
    if (selectedDate !== todayDate) return;

    const check = () => {
      const due = getDueReminderSlot(new Date());
      if (!due || due.date !== todayDate) return;

      const records = Object.values(recordsMap);
      const pending = listPendingRoutinesForDate(routines, records, todayDate);
      if (pending.length === 0) return;

      const storageKey = reminderStorageKey(due.date, due.slot);
      if (sessionStorage.getItem(storageKey)) return;

      sessionStorage.setItem(storageKey, '1');
      const message = buildReminderMessage(due.slot, pending.length);
      const routineTitles = pending.map(item => item.title);
      onReminderRef.current({ message, routineTitles });

      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification('Routine Challenger', {
            body: `${message} ${routineTitles.join(', ')}`,
          });
        }
      }
    };

    check();
    const timer = window.setInterval(check, POLL_MS);
    return () => window.clearInterval(timer);
  }, [recordsMap, routines, selectedDate, todayDate]);
}
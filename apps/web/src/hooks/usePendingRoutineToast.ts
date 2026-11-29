'use client';

import { useEffect, useRef } from 'react';
import { useAppSelector } from '@routine-challenger/store';
import { buildPendingRoutinesMessage, listPendingRoutinesForDate } from '@routine-challenger/core';

export interface PendingRoutineToastPayload {
  message: string;
  routineTitles: string[];
}

/**
 * 오늘 미완료 루틴이 있으면 페이지 최초 진입·새로 고침 시 1회 토스트를 띄운다.
 */
export function usePendingRoutineToast(onPending: (payload: PendingRoutineToastPayload) => void) {
  const { todayDate, selectedDate } = useAppSelector(state => state.date);
  const routines = useAppSelector(state => state.routine.routines);
  const recordsMap = useAppSelector(state => state.record.recordsMap);
  const onPendingRef = useRef(onPending);
  const shownRef = useRef(false);

  useEffect(() => {
    onPendingRef.current = onPending;
  }, [onPending]);

  useEffect(() => {
    if (shownRef.current) return;
    if (selectedDate !== todayDate) return;

    const records = Object.values(recordsMap);
    const pending = listPendingRoutinesForDate(routines, records, todayDate);
    if (pending.length === 0) return;

    shownRef.current = true;
    onPendingRef.current({
      message: buildPendingRoutinesMessage(pending.length),
      routineTitles: pending.map(item => item.title),
    });
  }, [recordsMap, routines, selectedDate, todayDate]);
}

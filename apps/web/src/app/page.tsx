'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from '@/components/Header/Header';
import { DateNavigator } from '@/components/DateNavigator/DateNavigator';
import { WeeklyTracker } from '@/components/WeeklyTracker/WeeklyTracker';
import { RoutineList } from '@/components/RoutineList/RoutineList';
import { StatsOverview } from '@/components/StatsOverview/StatsOverview';
import { PeriodStats } from '@/components/PeriodStats/PeriodStats';
import { usePendingRoutineToast } from '@/hooks/usePendingRoutineToast';
import { CreateRoutineModal } from '@/components/CreateRoutineModal/CreateRoutineModal';
import { TitleGalleryModal } from '@/components/TitleGalleryModal/TitleGalleryModal';
import { DataModal } from '@/components/DataModal/DataModal';
import { useAppSelector } from '@routine-challenger/store';
import { Icon } from '@routine-challenger/ui';
import { NATIVE_BACK_EXIT_CONFIRM_MS, useNativeBackButton } from '@/hooks/useNativeBackButton';
import styles from './page.module.scss';

export default function Home() {
  const [activeModal, setActiveModal] = useState<'create' | 'titles' | 'data' | null>(null);
  const [toast, setToast] = useState<
    | { type: 'title'; titleName: string }
    | { type: 'reminder'; message: string; routineTitles: string[] }
    | { type: 'exit' }
    | null
  >(null);
  const { selectedDate } = useAppSelector(state => state.date);

  const reminderTimerRef = useRef<number | null>(null);
  const REMINDER_TOAST_MS = 10000;

  const clearReminderTimer = useCallback(() => {
    if (reminderTimerRef.current !== null) {
      window.clearTimeout(reminderTimerRef.current);
      reminderTimerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearReminderTimer();
    setToast(null);
  }, [clearReminderTimer]);

  const handleExitPrompt = useCallback(() => {
    clearReminderTimer();
    setToast({ type: 'exit' });
  }, [clearReminderTimer]);

  const handleNativeBack = useCallback(() => {
    if (!activeModal) return false;
    setActiveModal(null);
    return true;
  }, [activeModal]);

  useNativeBackButton(handleExitPrompt, handleNativeBack);

  useEffect(() => {
    if (toast?.type !== 'exit') return;

    const timer = window.setTimeout(() => {
      setToast(current => (current?.type === 'exit' ? null : current));
    }, NATIVE_BACK_EXIT_CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleTitleUnlocked = (titleName: string) => {
    setToast({ type: 'title', titleName });
  };

  const handlePendingRoutineToast = useCallback(
    (payload: { message: string; routineTitles: string[] }) => {
      clearReminderTimer();
      setToast({
        type: 'reminder',
        message: payload.message,
        routineTitles: payload.routineTitles,
      });
      reminderTimerRef.current = window.setTimeout(() => {
        setToast(current => (current?.type === 'reminder' ? null : current));
        reminderTimerRef.current = null;
      }, REMINDER_TOAST_MS);
    },
    [clearReminderTimer]
  );

  usePendingRoutineToast(handlePendingRoutineToast);

  return (
    <div className={styles.mainLayout}>
      <Header
        onOpenTitleModal={() => setActiveModal('titles')}
        onOpenDataModal={() => setActiveModal('data')}
      />

      <div className={styles.page}>
        <section className={styles.dateSection} aria-label="날짜 선택">
          <DateNavigator />
          <WeeklyTracker />
        </section>

        <main className={styles.contentWrapper} id="main-content" tabIndex={-1}>
          <div className={styles.leftCol}>
            <RoutineList
              onOpenCreateModal={() => setActiveModal('create')}
              onTitleUnlocked={handleTitleUnlocked}
            />
          </div>

          <aside className={styles.sidebar} aria-labelledby="stats-title">
            <div className={styles.sidebarStack}>
              <StatsOverview />
              <PeriodStats />
            </div>
          </aside>
        </main>

        <footer className={styles.footer}>
          <span className={styles.footerAccent} aria-hidden="true" />
          <p>
            Routine Challenger는 AI를 활용해 제작되었으며, 모든 산출물의 소유권은 제작자인 저에게
            있습니다.
          </p>
        </footer>
      </div>

      {activeModal === 'create' && (
        <CreateRoutineModal onClose={() => setActiveModal(null)} selectedDate={selectedDate} />
      )}

      <TitleGalleryModal isOpen={activeModal === 'titles'} onClose={() => setActiveModal(null)} />

      {activeModal === 'data' && <DataModal onClose={() => setActiveModal(null)} />}

      <div className={styles.toastRegion} role="status" aria-live="polite" aria-atomic="true">
        {toast?.type === 'title' && (
          <div className={styles.toast}>
            <span className={styles.toastIcon} aria-hidden="true">
              <Icon name="trophy" size={18} />
            </span>
            <div className={styles.toastBody}>
              <div className={styles.toastTitle}>새로운 타이틀 획득!</div>
              <div className={styles.toastMessage}>
                축하합니다! <strong>{toast.titleName}</strong> 타이틀을 획득했습니다.
              </div>
            </div>
            <button
              type="button"
              className={styles.toastClose}
              onClick={dismissToast}
              aria-label="알림 닫기"
            >
              <Icon name="x" size={18} />
            </button>
          </div>
        )}

        {toast?.type === 'reminder' && (
          <div className={styles.toast}>
            <span className={`${styles.toastIcon} ${styles.toastIconNotice}`} aria-hidden="true">
              <Icon name="bell" size={18} />
            </span>
            <div className={styles.toastBody}>
              <div className={styles.toastTitle}>오늘의 루틴 알림</div>
              <div className={styles.toastMessage}>
                {toast.message}
                <br />
                <strong>{toast.routineTitles.join(', ')}</strong>
              </div>
            </div>
            <button
              type="button"
              className={styles.toastClose}
              onClick={dismissToast}
              aria-label="알림 닫기"
            >
              <Icon name="x" size={18} />
            </button>
          </div>
        )}

        {toast?.type === 'exit' && (
          <div className={styles.toast}>
            <span className={`${styles.toastIcon} ${styles.toastIconNotice}`} aria-hidden="true">
              <Icon name="bell" size={18} />
            </span>
            <div className={styles.toastBody}>
              <div className={styles.toastMessage}>뒤로가기를 한 번 더 누르면 앱이 종료됩니다.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

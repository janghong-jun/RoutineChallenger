'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from '@/components/Header/Header';
import { AndroidApkBanner } from '@/components/AndroidApkBanner/AndroidApkBanner';
import { DateNavigator } from '@/components/DateNavigator/DateNavigator';
import { WeeklyTracker } from '@/components/WeeklyTracker/WeeklyTracker';
import { RoutineList } from '@/components/RoutineList/RoutineList';
import { StatsOverview } from '@/components/StatsOverview/StatsOverview';
import { PeriodStats } from '@/components/PeriodStats/PeriodStats';
import { usePendingRoutineToast } from '@/hooks/usePendingRoutineToast';
import { useWebRoutineReminderToast } from '@/hooks/useWebRoutineReminderToast';
import { CreateRoutineModal } from '@/components/CreateRoutineModal/CreateRoutineModal';
import { TitleGalleryModal } from '@/components/TitleGalleryModal/TitleGalleryModal';
import { DataModal } from '@/components/DataModal/DataModal';
import { PasswordHelpModal } from '@/components/Auth/PasswordHelpModal';
import { ChangePasswordModal } from '@/components/DataModal/ChangePasswordModal';
import { NotificationSettingsModal } from '@/components/NotificationSettingsModal/NotificationSettingsModal';
import { DailyReflectionJournalModal } from '@/components/DailyReflection/DailyReflectionJournalModal';
import { useLocalNotifications } from '@/hooks/useLocalNotifications';
import { useAppSelector } from '@routine-challenger/store';
import { Icon } from '@routine-challenger/ui';
import { NATIVE_BACK_EXIT_CONFIRM_MS, useNativeBackButton } from '@/hooks/useNativeBackButton';
import { consumeNativeBack } from '@/lib/nativeBack';
import styles from './page.module.scss';

export default function Home() {
  const [activeModal, setActiveModal] = useState<
    'create' | 'titles' | 'data' | 'password-help' | 'password-change' | 'reflections' | null
  >(null);
  const [passwordChangeAccount, setPasswordChangeAccount] = useState<{
    email: string;
    userId: string;
  } | null>(null);
  const [passwordHelpEmail, setPasswordHelpEmail] = useState('');
  const [toast, setToast] = useState<
    | { type: 'title'; titleName: string }
    | { type: 'reminder'; message: string; routineTitles: string[] }
    | { type: 'exit' }
    | null
  >(null);
  const { selectedDate } = useAppSelector(state => state.date);
  const initializationError = useAppSelector(state => state.routine.error);
  const reminderTimerRef = useRef<number | null>(null);
  const REMINDER_TOAST_MS = 5000;

  const clearReminderTimer = useCallback(() => {
    if (reminderTimerRef.current !== null) {
      window.clearTimeout(reminderTimerRef.current);
      reminderTimerRef.current = null;
    }
  }, []);

  const handleNotificationOpened = useCallback(() => setActiveModal(null), []);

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

  const notifications = useLocalNotifications({
    onNotificationOpened: handleNotificationOpened,
    onWebReminderToast: handlePendingRoutineToast,
  });

  useWebRoutineReminderToast({
    enabled: !notifications.isNative,
    preferences: notifications.preferences,
    onRemind: handlePendingRoutineToast,
  });

  const dismissToast = useCallback(() => {
    clearReminderTimer();
    setToast(null);
  }, [clearReminderTimer]);

  const handleExitPrompt = useCallback(() => {
    clearReminderTimer();
    setToast({ type: 'exit' });
  }, [clearReminderTimer]);

  const handleNativeBack = useCallback(() => {
    if (toast && toast.type !== 'exit') {
      dismissToast();
      return true;
    }
    return consumeNativeBack();
  }, [dismissToast, toast]);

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

  usePendingRoutineToast(handlePendingRoutineToast);

  return (
    <div className={styles.mainLayout}>
      <Header
        onOpenTitleModal={() => setActiveModal('titles')}
        onOpenDataModal={() => setActiveModal('data')}
        onOpenNotificationSettings={notifications.openSettings}
      />
      <AndroidApkBanner />

      {initializationError && (
        <p className={styles.initializationError} role="alert">
          앱 데이터를 불러오지 못했습니다. 저장소와 네트워크 상태를 확인한 뒤 다시 실행해 주세요.
          <br />
          {initializationError}
        </p>
      )}

      <div className={styles.page}>
        <section className={styles.dateSection} aria-label="날짜 선택">
          <DateNavigator />
          <WeeklyTracker />
        </section>

        <main className={styles.contentWrapper} id="main-content" tabIndex={-1}>
          <div className={styles.leftCol}>
            <RoutineList
              onOpenCreateModal={() => setActiveModal('create')}
              onOpenReflectionJournal={() => setActiveModal('reflections')}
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
            © 2026 Routine Challenger. 코드&middot;디자인&middot;콘텐츠의 무단 복제 및 배포를
            금합니다.
          </p>
        </footer>
      </div>

      {activeModal === 'create' && (
        <CreateRoutineModal onClose={() => setActiveModal(null)} selectedDate={selectedDate} />
      )}

      <TitleGalleryModal isOpen={activeModal === 'titles'} onClose={() => setActiveModal(null)} />

      {activeModal === 'data' && (
        <DataModal
          onClose={() => setActiveModal(null)}
          onOpenPasswordHelp={email => {
            setPasswordHelpEmail(email ?? '');
            setActiveModal('password-help');
          }}
          onOpenPasswordChange={(email, userId) => {
            setPasswordChangeAccount({ email, userId });
            setActiveModal('password-change');
          }}
        />
      )}
      {activeModal === 'password-help' && (
        <PasswordHelpModal
          initialEmail={passwordHelpEmail}
          onClose={() => {
            setActiveModal(null);
            setPasswordHelpEmail('');
          }}
        />
      )}
      {activeModal === 'password-change' && passwordChangeAccount && (
        <ChangePasswordModal
          email={passwordChangeAccount.email}
          userId={passwordChangeAccount.userId}
          onClose={() => {
            setActiveModal(null);
            setPasswordChangeAccount(null);
          }}
        />
      )}

      <DailyReflectionJournalModal
        isOpen={activeModal === 'reflections'}
        onClose={() => setActiveModal(null)}
      />

      {notifications.modalMode && (
        <NotificationSettingsModal
          platform={notifications.isNative ? 'native' : 'web'}
          mode={notifications.modalMode}
          preferences={notifications.preferences}
          permission={notifications.permission}
          exactAlarmPermission={notifications.exactAlarmPermission}
          isReminderScheduled={notifications.isReminderScheduled}
          statusMessage={notifications.statusMessage}
          isBusy={notifications.isBusy}
          onClose={notifications.closeModal}
          onEnable={() => void notifications.enableNotifications()}
          onDisable={notifications.disableNotifications}
          onReminderTimeChange={notifications.updateReminderTime}
          onAddReminderTime={notifications.addReminderTime}
          onRemoveReminderTime={notifications.removeReminderTime}
          onTest={() => void notifications.runTestNotification()}
          onOpenAppSettings={() => void notifications.openAppNotificationSettings()}
          onOpenExactAlarmSettings={() => void notifications.openExactAlarmSettings()}
        />
      )}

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

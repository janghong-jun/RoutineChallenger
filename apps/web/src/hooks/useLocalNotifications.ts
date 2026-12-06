'use client';

import { App } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { PermissionState, PluginListenerHandle } from '@capacitor/core';
import {
  getKoreaTodayDateString,
  goToToday,
  useAppDispatch,
  useAppSelector,
} from '@routine-challenger/store';
import { buildPendingRoutinesMessage, listPendingRoutinesForDate } from '@routine-challenger/core';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  checkExactAlarmPermission,
  checkNotificationPermission,
  getNextAvailableReminderTime,
  isNotificationLaunchData,
  isValidReminderTime,
  PENDING_NOTIFICATION_OPEN_KEY,
  readNotificationPreferences,
  requestNotificationPermission,
  saveNotificationPreferences,
  scheduleTestNotification,
  syncRoutineReminder,
  type NotificationPreferences,
} from '@/lib/localNotifications';

interface NotificationSettingsPlugin {
  openAppNotificationSettings(): Promise<void>;
}

const NotificationSettings = registerPlugin<NotificationSettingsPlugin>('NotificationSettings');
const ONBOARDING_SEEN_KEY = 'rc_local_notification_onboarding_seen';

type ModalMode = 'onboarding' | 'settings' | null;

interface UseLocalNotificationsOptions {
  onNotificationOpened: () => void;
  onWebReminderToast?: (payload: { message: string; routineTitles: string[] }) => void;
}

interface UseLocalNotificationsResult {
  isNative: boolean;
  modalMode: ModalMode;
  preferences: NotificationPreferences;
  permission: PermissionState | null;
  exactAlarmPermission: PermissionState | null;
  isReminderScheduled: boolean | null;
  statusMessage: string;
  isBusy: boolean;
  openSettings: () => void;
  closeModal: () => void;
  enableNotifications: () => Promise<void>;
  disableNotifications: () => void;
  updateReminderTime: (index: number, time: string) => void;
  addReminderTime: () => void;
  removeReminderTime: (index: number) => void;
  runTestNotification: () => Promise<void>;
  openAppNotificationSettings: () => Promise<void>;
  openExactAlarmSettings: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '알림 설정 중 오류가 발생했습니다.';
}

function subscribeToNativePlatform(): () => void {
  return () => {};
}

function getNativePlatformSnapshot(): boolean {
  return Capacitor.isNativePlatform();
}

function getServerPlatformSnapshot(): boolean {
  return false;
}

function readOnboardingSeen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ONBOARDING_SEEN_KEY) === '1';
  } catch (error) {
    console.error('알림 최초 안내 상태를 읽지 못했습니다.', error);
    return false;
  }
}

export function useLocalNotifications({
  onNotificationOpened,
  onWebReminderToast,
}: UseLocalNotificationsOptions): UseLocalNotificationsResult {
  const isNative = useSyncExternalStore(
    subscribeToNativePlatform,
    getNativePlatformSnapshot,
    getServerPlatformSnapshot
  );
  const dispatch = useAppDispatch();
  const isDataInitialized = useAppSelector(state => state.user.isInitialized);
  const routines = useAppSelector(state => state.routine.routines);
  const recordsMap = useAppSelector(state => state.record.recordsMap);
  const { todayDate } = useAppSelector(state => state.date);
  const [preferences, setPreferences] = useState(readNotificationPreferences);
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [exactAlarmPermission, setExactAlarmPermission] = useState<PermissionState | null>(null);
  const [isReminderScheduled, setIsReminderScheduled] = useState<boolean | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(readOnboardingSeen);
  const [statusMessage, setStatusMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [notificationOpenVersion, setNotificationOpenVersion] = useState(0);
  const handledNotificationOpenVersion = useRef(0);
  const modalMode: ModalMode = isSettingsOpen
    ? 'settings'
    : isNative && isDataInitialized && permission !== null && !hasSeenOnboarding
      ? 'onboarding'
      : null;

  const refreshPermissionState = useCallback(async () => {
    const [nextPermission, nextExactAlarmPermission] = await Promise.all([
      checkNotificationPermission(),
      checkExactAlarmPermission(),
    ]);
    setPermission(nextPermission);
    setExactAlarmPermission(nextExactAlarmPermission);
  }, []);

  useEffect(() => {
    if (!isNative) return;

    let active = true;
    let appStateListener: PluginListenerHandle | null = null;
    let notificationActionListener: PluginListenerHandle | null = null;

    const refresh = () => {
      void refreshPermissionState().catch(error => {
        console.error('알림 권한 상태를 확인하지 못했습니다.', error);
        if (active) {
          setPermission('prompt');
          setStatusMessage(getErrorMessage(error));
        }
      });
    };

    refresh();

    void App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) return;

      if (todayDate !== getKoreaTodayDateString()) {
        dispatch(goToToday());
      }
      refresh();
    })
      .then(listener => {
        if (active) appStateListener = listener;
        else void listener.remove();
      })
      .catch(error => console.error('앱 상태 이벤트를 등록하지 못했습니다.', error));

    void LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
      if (!isNotificationLaunchData(notification.extra)) {
        console.warn('알림 실행 데이터가 없거나 올바르지 않아 홈 화면으로 이동합니다.');
      }

      try {
        window.sessionStorage.setItem(PENDING_NOTIFICATION_OPEN_KEY, '1');
      } catch (error) {
        console.error('알림 실행 정보를 임시 저장하지 못했습니다.', error);
      }
      setNotificationOpenVersion(version => version + 1);
    })
      .then(listener => {
        if (active) notificationActionListener = listener;
        else void listener.remove();
      })
      .catch(error => console.error('알림 클릭 이벤트를 등록하지 못했습니다.', error));

    return () => {
      active = false;
      if (appStateListener) void appStateListener.remove();
      if (notificationActionListener) void notificationActionListener.remove();
    };
  }, [dispatch, isNative, refreshPermissionState, todayDate]);

  useEffect(() => {
    if (!isNative || !isDataInitialized || permission === null) return;

    const pending = listPendingRoutinesForDate(routines, Object.values(recordsMap), todayDate);
    const shouldSchedule = preferences.enabled && permission === 'granted' && pending.length > 0;

    void syncRoutineReminder(shouldSchedule, preferences.times, shouldSchedule ? pending.length : 0)
      .then(setIsReminderScheduled)
      .catch(error => {
        console.error('미완료 루틴 알림 예약에 실패했습니다.', error);
        setIsReminderScheduled(false);
        setStatusMessage(getErrorMessage(error));
      });
  }, [isDataInitialized, isNative, permission, preferences, recordsMap, routines, todayDate]);

  useEffect(() => {
    if (!isNative) return;

    const [year, month, day] = getKoreaTodayDateString().split('-').map(Number);
    const nextMidnight = Date.UTC(year, month - 1, day + 1, -9);
    const timer = window.setTimeout(
      () => dispatch(goToToday()),
      Math.max(1_000, nextMidnight - Date.now() + 1_000)
    );

    return () => window.clearTimeout(timer);
  }, [dispatch, isNative, todayDate]);

  useEffect(() => {
    if (
      !isNative ||
      !isDataInitialized ||
      notificationOpenVersion === 0 ||
      handledNotificationOpenVersion.current === notificationOpenVersion
    ) {
      return;
    }
    handledNotificationOpenVersion.current = notificationOpenVersion;

    try {
      window.sessionStorage.removeItem(PENDING_NOTIFICATION_OPEN_KEY);
    } catch (error) {
      console.error('처리한 알림 실행 정보를 정리하지 못했습니다.', error);
    }

    dispatch(goToToday());
    onNotificationOpened();
    console.info('알림 클릭 후 초기 데이터 로딩이 완료되어 홈 화면을 표시했습니다.');
  }, [dispatch, isDataInitialized, isNative, notificationOpenVersion, onNotificationOpened]);

  const markOnboardingSeen = () => {
    try {
      window.localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
    } catch (error) {
      console.error('알림 최초 안내 상태를 저장하지 못했습니다.', error);
    }
    setHasSeenOnboarding(true);
  };

  const persistPreferences = (next: NotificationPreferences) => {
    try {
      saveNotificationPreferences(next);
      setPreferences(next);
      setStatusMessage('');
      return true;
    } catch (error) {
      console.error('알림 설정을 저장하지 못했습니다.', error);
      setStatusMessage(getErrorMessage(error));
      return false;
    }
  };

  const closeModal = () => {
    if (modalMode === 'onboarding') markOnboardingSeen();
    setIsSettingsOpen(false);
  };

  const enableNotifications = async () => {
    setIsBusy(true);
    setStatusMessage('');
    try {
      if (!isNative) {
        if (persistPreferences({ ...preferences, enabled: true })) {
          setStatusMessage(
            '선택한 시간에 미완료 루틴이 있으면 이 탭에서 토스트로 안내합니다. 탭이 닫혀 있으면 알림이 표시되지 않습니다.'
          );
        }
        return;
      }

      const nextPermission = await requestNotificationPermission();
      setPermission(nextPermission);
      if (nextPermission === 'granted') {
        if (persistPreferences({ ...preferences, enabled: true })) {
          setStatusMessage('미완료 루틴 알림을 사용합니다.');
        }
      } else {
        persistPreferences({ ...preferences, enabled: false });
        setStatusMessage(
          '알림 권한이 없어 자동 알림은 꺼져 있습니다. 앱 설정에서 다시 허용할 수 있습니다.'
        );
      }
      const wasOnboarding = modalMode === 'onboarding';
      markOnboardingSeen();
      if (wasOnboarding) setIsSettingsOpen(false);
    } catch (error) {
      console.error('알림 권한을 요청하지 못했습니다.', error);
      setStatusMessage(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const disableNotifications = () => {
    persistPreferences({ ...preferences, enabled: false });
    setStatusMessage(
      isNative ? '자동 알림을 사용하지 않습니다.' : '웹 토스트 알림을 사용하지 않습니다.'
    );
  };

  const updateReminderTime = (index: number, time: string) => {
    if (!isValidReminderTime(time) || index < 0 || index >= preferences.times.length) return;
    if (
      preferences.times.some(
        (existing, currentIndex) => currentIndex !== index && existing === time
      )
    ) {
      setStatusMessage('이미 등록된 시간입니다.');
      return;
    }

    const times = [...preferences.times];
    times[index] = time;
    persistPreferences({ ...preferences, times });
  };

  const addReminderTime = () => {
    const time = getNextAvailableReminderTime(preferences.times);
    if (time === null) {
      setStatusMessage('추가할 수 있는 알림 시간이 없습니다.');
      return;
    }

    persistPreferences({ ...preferences, times: [...preferences.times, time] });
  };

  const removeReminderTime = (index: number) => {
    if (preferences.times.length <= 1) {
      setStatusMessage('알림 시간은 하나 이상 등록해야 합니다.');
      return;
    }

    persistPreferences({
      ...preferences,
      times: preferences.times.filter((_, currentIndex) => currentIndex !== index),
    });
  };

  const runTestNotification = async () => {
    if (!isNative) {
      if (!onWebReminderToast) {
        setStatusMessage('토스트 알림을 표시할 수 없습니다.');
        return;
      }
      const pending = listPendingRoutinesForDate(routines, Object.values(recordsMap), todayDate);
      if (pending.length > 0) {
        onWebReminderToast({
          message: buildPendingRoutinesMessage(pending.length),
          routineTitles: pending.map(item => item.title),
        });
      } else {
        onWebReminderToast({
          message: '알림 테스트입니다. 오늘 미완료 루틴이 없어 예시 문구를 표시합니다.',
          routineTitles: ['(미완료 루틴 없음)'],
        });
      }
      setStatusMessage('토스트 알림 테스트를 표시했습니다.');
      return;
    }

    if (permission !== 'granted') {
      setStatusMessage('테스트 알림을 보내려면 먼저 알림 권한을 허용하세요.');
      return;
    }

    setIsBusy(true);
    setStatusMessage('');
    try {
      await scheduleTestNotification();
      setStatusMessage('테스트 알림을 5초 후에 표시하도록 예약했습니다.');
    } catch (error) {
      console.error('테스트 알림 예약에 실패했습니다.', error);
      setStatusMessage(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const openAppNotificationSettings = async () => {
    setIsBusy(true);
    setStatusMessage('');
    try {
      await NotificationSettings.openAppNotificationSettings();
    } catch (error) {
      console.error('Android 앱 알림 설정을 열지 못했습니다.', error);
      setStatusMessage(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const openExactAlarmSettings = async () => {
    setIsBusy(true);
    setStatusMessage('');
    try {
      const result = await LocalNotifications.changeExactNotificationSetting();
      setExactAlarmPermission(result.exact_alarm);
    } catch (error) {
      console.error('Android 정확한 알람 설정을 열지 못했습니다.', error);
      setStatusMessage(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const webReminderScheduled =
    !isNative &&
    preferences.enabled &&
    isDataInitialized &&
    listPendingRoutinesForDate(routines, Object.values(recordsMap), todayDate).length > 0;

  return {
    isNative,
    modalMode,
    preferences,
    permission,
    exactAlarmPermission,
    isReminderScheduled: isNative ? isReminderScheduled : webReminderScheduled,
    statusMessage,
    isBusy,
    openSettings: () => {
      setStatusMessage('');
      setIsSettingsOpen(true);
    },
    closeModal,
    enableNotifications,
    disableNotifications,
    updateReminderTime,
    addReminderTime,
    removeReminderTime,
    runTestNotification,
    openAppNotificationSettings,
    openExactAlarmSettings,
  };
}

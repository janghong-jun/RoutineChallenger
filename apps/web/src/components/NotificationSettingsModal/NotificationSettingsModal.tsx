'use client';

import React, { useRef } from 'react';
import type { PermissionState } from '@capacitor/core';
import { Icon } from '@routine-challenger/ui';
import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import type { NotificationPreferences } from '@/lib/localNotifications';
import styles from './NotificationSettingsModal.module.scss';

const REMINDER_HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'));
const REMINDER_MINUTES = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'));

interface NotificationSettingsModalProps {
  platform: 'web' | 'native';
  mode: 'onboarding' | 'settings';
  preferences: NotificationPreferences;
  permission: PermissionState | null;
  exactAlarmPermission: PermissionState | null;
  isReminderScheduled: boolean | null;
  statusMessage: string;
  isBusy: boolean;
  onClose: () => void;
  onEnable: () => void;
  onDisable: () => void;
  onReminderTimeChange: (index: number, time: string) => void;
  onAddReminderTime: () => void;
  onRemoveReminderTime: (index: number) => void;
  onTest: () => void;
  onOpenAppSettings: () => void;
  onOpenExactAlarmSettings: () => void;
}

function getPermissionLabel(permission: PermissionState | null): string {
  if (permission === 'granted') return '허용';
  if (permission === 'denied') return '거부됨';
  if (permission === 'prompt') return '허용 필요';
  return '확인 중';
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  platform,
  mode,
  preferences,
  permission,
  exactAlarmPermission,
  isReminderScheduled,
  statusMessage,
  isBusy,
  onClose,
  onEnable,
  onDisable,
  onReminderTimeChange,
  onAddReminderTime,
  onRemoveReminderTime,
  onTest,
  onOpenAppSettings,
  onOpenExactAlarmSettings,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const isOnboarding = mode === 'onboarding';
  const isWeb = platform === 'web';

  useModalAccessibility(true, dialogRef, onClose);

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        ref={dialogRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-modal-title"
        aria-describedby="notification-modal-description"
        aria-busy={isBusy}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 className={styles.title} id="notification-modal-title">
            {isOnboarding ? '알림 권한 설정' : '알림 설정'}
          </h2>
          {!isOnboarding && (
            <button
              type="button"
              className={styles.closeButton}
              aria-label="알림 설정 창 닫기"
              onClick={onClose}
            >
              <Icon name="x" size={18} />
            </button>
          )}
        </div>

        <div className={styles.body}>
          <p className={styles.description} id="notification-modal-description">
            {isWeb
              ? '자동 알림을 켜면 오늘 미완료 루틴이 있을 때 선택한 시각(한국 시간)에 이 페이지에서 토스트로 안내합니다. 브라우저 탭이 열려 있어야 하며, 탭이 닫혀 있거나 백그라운드만 있는 동안에는 표시되지 않습니다. 첫 방문·새로고침 시에도 미완료가 있으면 한 번 안내합니다.'
              : '알림 권한을 허용하고 자동 알림을 켜면, 오늘 미완료 루틴이 있을 때 선택한 시간에 기기 시간대 기준으로 매일 알림을 발송합니다. 미완료 루틴이 없으면 알림을 발송하지 않습니다. 알림 권한이 없어도 루틴 기록은 계속 사용할 수 있습니다.'}
          </p>

          {!isOnboarding && (
            <>
              {isWeb ? (
                <div className={styles.permissionRow}>
                  <span>오늘 토스트 알림</span>
                  <strong>
                    {preferences.enabled
                      ? isReminderScheduled
                        ? '대기 중'
                        : '미완료 없음'
                      : '꺼짐'}
                  </strong>
                </div>
              ) : (
                <>
                  <div className={styles.permissionRow}>
                    <span>알림 권한</span>
                    <strong>{getPermissionLabel(permission)}</strong>
                  </div>
                  <div className={styles.permissionRow}>
                    <span>미완료 알림 예약</span>
                    <strong>
                      {isReminderScheduled === null
                        ? '확인 중'
                        : isReminderScheduled
                          ? '예약됨'
                          : '예약 없음'}
                    </strong>
                  </div>
                  {permission !== 'granted' && (
                    <button
                      type="button"
                      className={styles.secondaryAction}
                      onClick={onOpenAppSettings}
                      disabled={isBusy}
                    >
                      Android 앱 알림 설정 열기
                    </button>
                  )}
                  <div className={styles.permissionRow}>
                    <span>정확한 알람</span>
                    <strong>{getPermissionLabel(exactAlarmPermission)}</strong>
                  </div>
                  {exactAlarmPermission !== null && exactAlarmPermission !== 'granted' && (
                    <button
                      type="button"
                      className={styles.secondaryAction}
                      onClick={onOpenExactAlarmSettings}
                      disabled={isBusy}
                    >
                      정확한 알람 설정 열기
                    </button>
                  )}
                  {exactAlarmPermission !== 'granted' && (
                    <p className={styles.hint}>
                      정확한 알람 권한이 없어도 예약은 유지되지만 Android가 알림 시각을 늦출 수
                      있습니다.
                    </p>
                  )}
                </>
              )}
            </>
          )}

          <div className={styles.timeSettings}>
            <div className={styles.timeHeading}>
              <span>매일 알림 시간</span>
              <button
                type="button"
                className={styles.addTimeButton}
                onClick={onAddReminderTime}
                disabled={isBusy}
              >
                시간 추가
              </button>
            </div>
            <div className={styles.timeList}>
              {preferences.times.map((time, index) => (
                <div className={styles.timeRow} key={`reminder-time-${index}`}>
                  <div className={styles.timeField}>
                    <span>알림 {index + 1}</span>
                    <div className={styles.timePicker}>
                      <label className={styles.timeSelectGroup}>
                        <select
                          className={styles.timeSelect}
                          aria-label={`알림 ${index + 1} 시`}
                          value={time.slice(0, 2)}
                          onChange={event =>
                            onReminderTimeChange(index, `${event.target.value}:${time.slice(3, 5)}`)
                          }
                          disabled={isBusy}
                        >
                          {REMINDER_HOURS.map(hour => (
                            <option key={hour} value={hour}>
                              {hour}
                            </option>
                          ))}
                        </select>
                        <span>시</span>
                      </label>
                      <label className={styles.timeSelectGroup}>
                        <select
                          className={styles.timeSelect}
                          aria-label={`알림 ${index + 1} 분`}
                          value={time.slice(3, 5)}
                          onChange={event =>
                            onReminderTimeChange(index, `${time.slice(0, 2)}:${event.target.value}`)
                          }
                          disabled={isBusy}
                        >
                          {REMINDER_MINUTES.map(minute => (
                            <option key={minute} value={minute}>
                              {minute}
                            </option>
                          ))}
                        </select>
                        <span>분</span>
                      </label>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.removeTimeButton}
                    onClick={() => onRemoveReminderTime(index)}
                    disabled={isBusy || preferences.times.length <= 1}
                    aria-label={`${time} 알림 시간 삭제`}
                  >
                    삭제
                  </button>
                </div>
              ))}
            </div>
          </div>

          {isOnboarding ? (
            <div className={styles.actionGroup}>
              <button
                type="button"
                className={styles.primaryAction}
                onClick={onEnable}
                disabled={isBusy}
              >
                {permission === 'granted' ? '미완료 알림 켜기' : '알림 허용 및 켜기'}
              </button>
              <button
                type="button"
                className={styles.secondaryAction}
                onClick={onClose}
                disabled={isBusy}
              >
                나중에
              </button>
            </div>
          ) : (
            <>
              <label className={styles.toggleRow}>
                <input
                  type="checkbox"
                  checked={preferences.enabled}
                  onChange={event => (event.target.checked ? onEnable() : onDisable())}
                  disabled={isBusy || (!isWeb && permission === null)}
                />
                <span>미완료 루틴 자동 알림 사용</span>
              </label>
              {/* {isWeb && (
                <>
                  <div className={styles.actionGroup}>
                    <button
                      type="button"
                      className={styles.primaryAction}
                      onClick={onTest}
                      disabled={isBusy}
                    >
                      토스트 알림 테스트
                    </button>
                  </div>
                  <p className={styles.hint}>
                    지금 화면 하단에 루틴 알림 토스트가 어떻게 보이는지 확인할 수 있습니다.
                  </p>
                </>
              )} */}
            </>
          )}

          {statusMessage && (
            <p className={styles.status} role="status" aria-live="polite" aria-atomic="true">
              {statusMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

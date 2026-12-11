'use client';

import React, { useRef, useState } from 'react';
import {
  normalizeAppDataSnapshot,
  parseAppDataSnapshot,
  SNAPSHOT_IMPORT_POLICY,
} from '@routine-challenger/core';
import { getKoreaTodayDateString } from '@routine-challenger/store';
import { getStorageContainer } from '@routine-challenger/storage';
import { Icon } from '@routine-challenger/ui';
import type { AppDataSnapshot } from '@routine-challenger/types';
import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import { exportJsonFile } from '@/lib/exportJsonFile';
import { markInitialSeedLoaded } from '@/lib/initialDataSeed';
import { flushCloudSyncNow } from '@/lib/supabase/cloudAutoSync';
import { CLOUD_SYNC_WARNING_KEY } from '@/lib/supabase/userDataSync';
import { useAuth } from '@/providers/AuthProvider';
import styles from './DataModal.module.scss';

interface DataModalProps {
  onClose: () => void;
  onOpenPasswordHelp: (email: string | null) => void;
  onOpenPasswordChange: (email: string, userId: string) => void;
}

const EMPTY_SNAPSHOT: AppDataSnapshot = {
  schemaVersion: 4,
  routines: [],
  records: [],
  expHistory: [],
  userProfile: null,
  customHolidays: [],
  userRoutineTemplates: [],
  dailyReflections: [],
};

export const DataModal: React.FC<DataModalProps> = ({
  onClose,
  onOpenPasswordHelp,
  onOpenPasswordChange,
}) => {
  const { configured: supabaseOn, session, email, signOutAndSync } = useAuth();
  const showLocalJsonBackup = !supabaseOn;
  const modalTitle = supabaseOn ? '계정 · 데이터' : 'JSON 데이터 관리';
  const accountEmail = session?.user.email;
  const dialogRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState(() =>
    typeof window !== 'undefined' ? (sessionStorage.getItem(CLOUD_SYNC_WARNING_KEY) ?? '') : ''
  );
  const [busy, setBusy] = useState(false);

  useModalAccessibility(true, dialogRef, onClose);

  const handleExport = async () => {
    setBusy(true);
    setStatus('');

    try {
      const snapshot = await getStorageContainer().exportSnapshot();
      const filename = `routine-challenger-${new Date().toISOString().slice(0, 10)}.json`;
      const mode = await exportJsonFile(filename, JSON.stringify(snapshot, null, 2));
      setStatus(
        mode === 'share'
          ? '공유·저장 메뉴에서 JSON을 Downloads 등에 저장하세요.'
          : 'JSON 파일을 내보냈습니다.'
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '내보내기에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setStatus('');

    try {
      if (file.size > SNAPSHOT_IMPORT_POLICY.maxFileBytes) {
        throw new Error(
          `가져올 JSON 파일은 ${Math.round(SNAPSHOT_IMPORT_POLICY.maxFileBytes / (1024 * 1024))}MB 이하여야 합니다.`
        );
      }

      const rawText = await file.text();
      if (rawText.length > SNAPSHOT_IMPORT_POLICY.maxFileBytes) {
        throw new Error(
          `가져올 JSON 파일은 ${Math.round(SNAPSHOT_IMPORT_POLICY.maxFileBytes / (1024 * 1024))}MB 이하여야 합니다.`
        );
      }

      const parsed: unknown = JSON.parse(rawText);
      const validation = parseAppDataSnapshot(parsed);
      if (!validation.ok) {
        throw new Error(validation.message);
      }

      const { snapshot } = validation;
      const reflectionCount = snapshot.dailyReflections?.length ?? 0;
      const confirmationMessage = `루틴 ${snapshot.routines.length}개, 실천 기록 ${snapshot.records.length}개, 경험치 내역 ${snapshot.expHistory.length}개, 하루 소감 ${reflectionCount}개를 가져올까요? 현재 브라우저 저장소 데이터는 이 파일 내용으로 교체됩니다.`;

      if (!window.confirm(confirmationMessage)) {
        return;
      }

      await getStorageContainer().importSnapshot(
        normalizeAppDataSnapshot(snapshot, getKoreaTodayDateString())
      );
      setStatus('JSON 데이터를 가져왔습니다. 화면을 새로고침합니다.');
      window.location.reload();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '가져오기에 실패했습니다.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  };

  const handleSyncNow = async () => {
    if (!session?.user.id) {
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      await flushCloudSyncNow(session.user.id);
      setStatus('클라우드와 동기화했습니다.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '동기화에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setStatus('');
    try {
      await signOutAndSync();
      setStatus('로그아웃했습니다.');
      window.location.reload();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '로그아웃에 실패했습니다.');
      setBusy(false);
    }
  };

  const handleReset = async () => {
    const confirmed = window.confirm(
      '이 기기에 저장된 루틴·실천·경험치·타이틀·템플릿 데이터를 모두 삭제할까요?\n되돌릴 수 없습니다. 필요하면 먼저 내보내기로 백업하세요.'
    );
    if (!confirmed) return;

    setBusy(true);
    setStatus('');

    try {
      await getStorageContainer().importSnapshot(EMPTY_SNAPSHOT);
      markInitialSeedLoaded();
      setStatus('데이터를 초기화했습니다. 화면을 새로고침합니다.');
      window.location.reload();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '초기화에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        ref={dialogRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="data-modal-title"
        aria-describedby="data-modal-description"
        aria-busy={busy}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 className={styles.title} id="data-modal-title">
            {modalTitle}
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label={`${modalTitle} 창 닫기`}
            onClick={onClose}
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className={styles.body}>
          <p className={styles.description} id="data-modal-description">
            {supabaseOn ? (
              <>
                루틴·경험치는 로그인 계정의 <strong>클라우드</strong>에 <strong>자동 동기화</strong>
                됩니다(변경 후 약 2.5초, 탭 전환·로그아웃 시 즉시). 다른 기기에서 같은 계정으로
                로그인하면 이어서 사용할 수 있습니다.
              </>
            ) : (
              <>
                루틴·실천·경험치·타이틀은 이 브라우저 IndexedDB에 저장됩니다.{' '}
                <strong>내보내기</strong>로 백업하고, <strong>가져오기</strong>로 복원하거나,{' '}
                <strong>초기화</strong>로 전부 지울 수 있습니다.
              </>
            )}
          </p>

          {supabaseOn && session && (
            <section
              className={`${styles.cloudSection} ${styles.cloudSectionOnly}`}
              aria-label="계정 및 클라우드"
            >
              <p className={styles.cloudEmail}>
                <span className={styles.cloudEmailLabel}>로그인 계정 </span>
                {email ?? '이메일 없음'}
              </p>
              <div className={`${styles.actionGroup} ${styles.col2}`}>
                {accountEmail && (
                  <button
                    type="button"
                    className={`${styles.dataAction} ${styles.dataActionImport}`}
                    onClick={() => onOpenPasswordChange(accountEmail, session.user.id)}
                    disabled={busy}
                  >
                    비밀번호 변경
                  </button>
                )}
                <button
                  type="button"
                  className={`${styles.dataAction} ${styles.dataActionSecondary}`}
                  onClick={() => onOpenPasswordHelp(accountEmail ?? null)}
                  disabled={busy}
                >
                  비밀번호 찾기
                </button>
                <button
                  type="button"
                  className={`${styles.dataAction} ${styles.dataActionExport}`}
                  onClick={() => void handleSyncNow()}
                  disabled={busy}
                >
                  지금 동기화
                </button>
                <button
                  type="button"
                  className={`${styles.dataAction} ${styles.dataActionReset}`}
                  onClick={() => void handleSignOut()}
                  disabled={busy}
                >
                  로그아웃
                </button>
              </div>
            </section>
          )}

          {showLocalJsonBackup && (
            <div className={styles.actionGroup}>
              <button
                type="button"
                className={`${styles.dataAction} ${styles.dataActionExport}`}
                onClick={handleExport}
                disabled={busy}
              >
                내보내기
              </button>

              <label
                className={`${styles.dataAction} ${styles.dataActionImport}`}
                htmlFor="routine-data-import"
                aria-disabled={busy}
              >
                가져오기
                <input
                  id="routine-data-import"
                  type="file"
                  accept=".json,application/json"
                  aria-label="가져올 JSON 백업 파일 선택"
                  onChange={handleImport}
                  disabled={busy}
                />
              </label>

              <button
                type="button"
                className={`${styles.dataAction} ${styles.dataActionReset}`}
                onClick={() => void handleReset()}
                disabled={busy}
              >
                초기화
              </button>
            </div>
          )}

          {status && (
            <p className={styles.status} role="status" aria-live="polite" aria-atomic="true">
              {status}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

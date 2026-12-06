'use client';

import React, { useId, useRef, useState } from 'react';
import { DAILY_REFLECTION_POLICY } from '@routine-challenger/data';
import {
  assertCanSaveDailyReflection,
  buildDailyReflection,
  validateDailyReflectionContent,
} from '@routine-challenger/core';
import { DailyReflection } from '@routine-challenger/types';
import { useAppDispatch, upsertDailyReflection } from '@routine-challenger/store';
import { getStorageContainer } from '@routine-challenger/storage';
import { Icon } from '@routine-challenger/ui';
import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import styles from './DailyReflectionModal.module.scss';

interface DailyReflectionModalProps {
  date: string;
  todayDate: string;
  existing?: DailyReflection;
  onClose: () => void;
  /** 소감 모음 등 상위 모달 위에 겹칠 때 레이어 순서 */
  variant?: 'default' | 'stacked';
}

export const DailyReflectionModal: React.FC<DailyReflectionModalProps> = ({
  date,
  todayDate,
  existing,
  onClose,
  variant = 'default',
}) => {
  const dispatch = useAppDispatch();
  const dialogRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const formId = useId();
  const contentFieldId = `${formId}-content`;
  const noticeId = `${formId}-notice`;
  const counterId = `${formId}-counter`;

  const [draft, setDraft] = useState(existing?.content ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useModalAccessibility(true, dialogRef, onClose, { initialFocusRef: textareaRef });

  const trimmedLength = draft.replace(/\r\n/g, '\n').trim().length;
  const { hardMaxLength, recommendedMinLength, recommendedMaxLength } = DAILY_REFLECTION_POLICY;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      assertCanSaveDailyReflection(date, todayDate);
      const validation = validateDailyReflectionContent(draft);
      if (!validation.ok) {
        setError(validation.message);
        return;
      }

      setBusy(true);
      const reflection = buildDailyReflection({
        date,
        rawContent: draft,
        existing,
      });
      await getStorageContainer().dailyReflections.save(reflection);
      dispatch(upsertDailyReflection(reflection));
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '소감을 저장하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`${styles.overlay} ${variant === 'stacked' ? styles.overlayStacked : ''}`}
      role="presentation"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${formId}-title`}
        aria-describedby={noticeId}
        aria-busy={busy}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 className={styles.title} id={`${formId}-title`}>
            오늘의 소감
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="오늘의 소감 창 닫기"
            onClick={onClose}
            disabled={busy}
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className={styles.notice} id={noticeId}>
          <span aria-hidden="true">
            <Icon name="info" size={16} />
          </span>
          <span>
            오늘 하루를 짧게 돌아보세요. {recommendedMinLength}~{recommendedMaxLength}자 정도를
            권장하며, 최대 {hardMaxLength}자까지 작성할 수 있습니다.
          </span>
        </div>

        <form
          id={`${formId}-form`}
          className={styles.body}
          onSubmit={event => void handleSubmit(event)}
        >
          <label className={styles.label} htmlFor={contentFieldId}>
            소감
          </label>
          <textarea
            ref={textareaRef}
            id={contentFieldId}
            className={styles.textarea}
            value={draft}
            onChange={event => setDraft(event.target.value)}
            rows={8}
            maxLength={hardMaxLength}
            disabled={busy}
            aria-describedby={`${noticeId} ${counterId}`}
            placeholder="오늘 루틴을 마치고 느낀 점, 내일의 다짐 등을 적어 보세요."
          />

          <p className={styles.counter} id={counterId} aria-live="polite">
            {trimmedLength} / {hardMaxLength}자
            {trimmedLength > 0 &&
              trimmedLength < recommendedMinLength &&
              ` · ${recommendedMinLength}자 이상 권장`}
          </p>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </form>

        <div className={styles.footer}>
          <button type="button" className={styles.cancelButton} onClick={onClose} disabled={busy}>
            취소
          </button>
          <button
            type="submit"
            form={`${formId}-form`}
            className={styles.saveButton}
            disabled={busy}
          >
            {existing ? '수정 저장' : '저장'}
          </button>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useMemo, useRef, useState } from 'react';
import { getDailyReflectionAccess, sortDailyReflectionsByDateDesc } from '@routine-challenger/core';
import { useAppDispatch, useAppSelector, setSelectedDate } from '@routine-challenger/store';
import { Icon } from '@routine-challenger/ui';
import { formatDateLabelA11y } from '@/lib/formatDateA11y';
import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import { DailyReflectionModal } from './DailyReflectionModal';
import styles from './DailyReflectionJournalModal.module.scss';

interface DailyReflectionJournalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyReflectionJournalModal: React.FC<DailyReflectionJournalModalProps> = ({
  isOpen,
  onClose,
}) => {
  const dispatch = useAppDispatch();
  const dialogRef = useRef<HTMLDivElement>(null);
  const { todayDate } = useAppSelector(state => state.date);
  const byDate = useAppSelector(state => state.dailyReflection.byDate);
  const [editDate, setEditDate] = useState<string | null>(null);

  useModalAccessibility(isOpen, dialogRef, onClose);

  const entries = useMemo(() => sortDailyReflectionsByDateDesc(Object.values(byDate)), [byDate]);

  if (!isOpen) return null;

  const handleGoToDate = (date: string) => {
    dispatch(setSelectedDate(date));
    onClose();
  };

  return (
    <>
      <div className={styles.overlay} role="presentation" onClick={onClose}>
        <div
          ref={dialogRef}
          className={styles.modal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reflection-journal-title"
          aria-describedby="reflection-journal-notice"
          tabIndex={-1}
          onClick={event => event.stopPropagation()}
        >
          <div className={styles.header}>
            <h2 id="reflection-journal-title" className={styles.title}>
              하루 소감 모음
            </h2>
            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              aria-label="하루 소감 모음 닫기"
            >
              <Icon name="x" size={18} />
            </button>
          </div>

          <div className={styles.notice} id="reflection-journal-notice">
            <span aria-hidden="true">
              <Icon name="info" size={16} />
            </span>
            <span>
              날짜별로 작성한 회고를 모아 볼 수 있습니다. 항목을 선택하면 해당 날짜 루틴 화면으로
              이동합니다. 오늘 소감만 수정할 수 있습니다.
            </span>
          </div>

          {entries.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon} aria-hidden="true">
                <Icon name="pen" size={22} />
              </span>
              <p className={styles.emptyTitle}>아직 작성된 소감이 없습니다.</p>
              <p className={styles.emptyDesc}>
                루틴 목록 아래 「오늘의 소감」에서 첫 회고를 남겨 보세요.
              </p>
            </div>
          ) : (
            <ul className={styles.list}>
              {entries.map(entry => {
                const access = getDailyReflectionAccess(entry.date, todayDate);
                const isToday = entry.date === todayDate;
                const dateLabel = formatDateLabelA11y(entry.date);

                return (
                  <li key={entry.date} className={styles.entry}>
                    <article className={styles.entryCard} aria-label={`${dateLabel} 소감`}>
                      <div className={styles.entryHeader}>
                        <div className={styles.dateRow}>
                          <time dateTime={entry.date} className={styles.date}>
                            {dateLabel}
                          </time>
                          {isToday && <span className={styles.todayBadge}>오늘</span>}
                        </div>
                        <span className={styles.meta}>
                          {entry.content.length.toLocaleString()}자
                        </span>
                      </div>
                      <p className={styles.content}>{entry.content}</p>
                      <div className={styles.entryActions}>
                        <button
                          type="button"
                          className={styles.secondaryAction}
                          onClick={() => handleGoToDate(entry.date)}
                        >
                          이 날짜로 이동
                        </button>
                        {access === 'editable' && (
                          <button
                            type="button"
                            className={styles.primaryAction}
                            onClick={() => setEditDate(entry.date)}
                          >
                            수정
                          </button>
                        )}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {editDate && (
        <DailyReflectionModal
          variant="stacked"
          date={editDate}
          todayDate={todayDate}
          existing={byDate[editDate]}
          onClose={() => setEditDate(null)}
        />
      )}
    </>
  );
};

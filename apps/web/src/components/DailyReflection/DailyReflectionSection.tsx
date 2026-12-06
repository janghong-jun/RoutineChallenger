'use client';

import React, { useState } from 'react';
import { getDailyReflectionAccess } from '@routine-challenger/core';
import { useAppSelector } from '@routine-challenger/store';
import { Icon } from '@routine-challenger/ui';
import { DailyReflectionModal } from './DailyReflectionModal';
import styles from './DailyReflectionSection.module.scss';

interface DailyReflectionSectionProps {
  selectedDate: string;
  onOpenJournal: () => void;
}

export const DailyReflectionSection: React.FC<DailyReflectionSectionProps> = ({
  selectedDate,
  onOpenJournal,
}) => {
  const { todayDate } = useAppSelector(state => state.date);
  const reflection = useAppSelector(state => state.dailyReflection.byDate[selectedDate]);
  const [modalOpen, setModalOpen] = useState(false);

  const access = getDailyReflectionAccess(selectedDate, todayDate);
  if (access === 'unavailable') {
    return null;
  }

  const isToday = access === 'editable';
  const sectionTitle = isToday ? '오늘의 소감' : '그날의 소감';
  const hasContent = Boolean(reflection?.content);

  return (
    <>
      <section className={styles.card} aria-label={sectionTitle}>
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <Icon name="pen" size={18} aria-hidden="true" />
            <h2 className={styles.title}>{sectionTitle}</h2>
          </div>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.journalButton}
              onClick={onOpenJournal}
              aria-label="날짜별 하루 소감 모음 보기"
            >
              모아 보기
            </button>
            {isToday && (
              <button
                type="button"
                className={styles.editButton}
                onClick={() => setModalOpen(true)}
                aria-label={hasContent ? '오늘의 소감 수정' : '오늘의 소감 작성'}
              >
                {hasContent ? '수정' : '작성'}
              </button>
            )}
          </div>
        </div>

        {hasContent ? (
          <p className={styles.content}>{reflection?.content}</p>
        ) : (
          <p className={styles.empty}>
            {isToday
              ? '하루를 마무리하며 짧은 회고를 남겨 보세요.'
              : '이 날짜에는 작성된 소감이 없습니다.'}
          </p>
        )}

        {isToday && !hasContent && (
          <button type="button" className={styles.ctaButton} onClick={() => setModalOpen(true)}>
            소감 작성하기
          </button>
        )}
      </section>

      {modalOpen && isToday && (
        <DailyReflectionModal
          date={selectedDate}
          todayDate={todayDate}
          existing={reflection}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
};

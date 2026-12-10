'use client';

import React, { useState, useEffect } from 'react';
import { useAppSelector } from '@routine-challenger/store';
import { Icon, getTitleIconName } from '@routine-challenger/ui';
import { useAuth } from '@/providers/AuthProvider';
import styles from './Header.module.scss';

interface HeaderProps {
  onOpenTitleModal: () => void;
  onOpenDataModal: () => void;
  onOpenNotificationSettings?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenTitleModal,
  onOpenDataModal,
  onOpenNotificationSettings,
}) => {
  const { totalExp, selectedTitleId, titles, currentStreak } = useAppSelector(state => state.user);
  const { configured: supabaseOn } = useAuth();
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const currentTheme =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      setTheme(currentTheme);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('rc_theme', nextTheme);
  };

  const currentTitle = titles.find(t => t.id === selectedTitleId) || titles[0];

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          {/* 로고: 진행 링 + 체크. 장식용이므로 스크린리더에서 숨긴다. */}
          <svg className={styles.brandMark} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" className={styles.brandRing} />
            <path d="M12 3a9 9 0 0 1 9 9" className={styles.brandArc} />
            <path d="M8.5 12.5l2.4 2.4 4.6-5" className={styles.brandCheck} />
          </svg>
          <h1 className={styles.brandName}>Routine Challenger</h1>
        </div>

        <div className={styles.status}>
          <button
            type="button"
            className={styles.titleButton}
            onClick={onOpenTitleModal}
            aria-label={`대표 타이틀 ${currentTitle?.name || '첫걸음'}. 전체 타이틀 보기`}
          >
            <Icon name={getTitleIconName(currentTitle?.id || 'first_step')} size={16} />
            <span aria-hidden="true">{currentTitle?.name || '첫걸음'}</span>
          </button>

          <div
            className={styles.stat}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            aria-label={`경험치 ${totalExp.toLocaleString()} EXP. 성공 시 획득, 평일 미실천 시 차감`}
          >
            <Icon name="zap" size={16} className={styles.expIcon} />
            <span className={styles.statValue} aria-hidden="true">
              {totalExp.toLocaleString()}
            </span>
            <span className={styles.statUnit} aria-hidden="true">
              EXP
            </span>
          </div>

          <div
            className={styles.stat}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            aria-label={`연속 실천 ${currentStreak}일`}
          >
            <Icon name="flame" size={16} className={styles.streakIcon} />
            <span className={styles.statValue} aria-hidden="true">
              {currentStreak}
            </span>
            <span className={`${styles.statUnit} ${styles.statUnitTight}`} aria-hidden="true">
              일 연속
            </span>
          </div>
        </div>

        <div className={styles.actions}>
          {onOpenNotificationSettings && (
            <button
              type="button"
              className={styles.themeButton}
              onClick={onOpenNotificationSettings}
              aria-label="알림 설정 열기"
            >
              <Icon name="bell" size={18} />
            </button>
          )}
          <button
            type="button"
            className={styles.themeButton}
            onClick={onOpenDataModal}
            aria-label={
              supabaseOn
                ? '계정 및 클라우드 데이터 관리 열기'
                : 'JSON 데이터 관리 열기. 내보내기 및 가져오기'
            }
          >
            <Icon name="save" size={18} />
          </button>
          <button
            type="button"
            className={styles.themeButton}
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
            aria-pressed={theme === 'dark'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
          </button>
        </div>
      </div>
    </header>
  );
};

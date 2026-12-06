import React from 'react';
import { RoutineCategory, DifficultyLevel } from '@routine-challenger/types';
import { getDayTypeDisplay, type DayTypeKind } from '@routine-challenger/core';
import { CATEGORY_METADATA, DIFFICULTY_METADATA } from './tokens';
import { Icon } from './Icon';
import styles from './badges.module.scss';

export interface CategoryBadgeProps {
  category: RoutineCategory;
  showIcon?: boolean;
  className?: string;
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({
  category,
  showIcon = true,
  className = '',
}) => {
  const meta = CATEGORY_METADATA[category];
  return (
    <span className={`${styles.categoryBadge} ${className}`} data-category={category}>
      {showIcon && <Icon name={meta.icon} size={14} className={styles.categoryIcon} />}
      <span>{meta.label}</span>
    </span>
  );
};

export interface DifficultyBadgeProps {
  level: DifficultyLevel;
  className?: string;
}

const DIFFICULTY_STEPS = [1, 2, 3, 4, 5];

export const DifficultyBadge: React.FC<DifficultyBadgeProps> = ({ level, className = '' }) => {
  const meta = DIFFICULTY_METADATA[level];
  return (
    <span className={`${styles.difficultyBadge} ${className}`}>
      {/* 난이도 단계 막대: 텍스트로 같은 정보를 제공하므로 장식용 */}
      <span className={styles.difficultyBars} aria-hidden="true">
        {DIFFICULTY_STEPS.map(step => (
          <span key={step} className={step <= level ? styles.barOn : styles.barOff} />
        ))}
      </span>
      <span>
        Lv.{meta.level} {meta.name}
      </span>
    </span>
  );
};

export interface ExpBadgeProps {
  amount: number;
  isHolidayBonus?: boolean;
  className?: string;
}

export const ExpBadge: React.FC<ExpBadgeProps> = ({
  amount,
  isHolidayBonus = false,
  className = '',
}) => {
  const isPositive = amount > 0;
  const toneClass = isHolidayBonus
    ? styles.holidayExp
    : isPositive
      ? styles.positiveExp
      : styles.negativeExp;

  return (
    <span className={`${styles.expBadge} ${toneClass} ${className}`}>
      <Icon name={isHolidayBonus ? 'sparkles' : 'zap'} size={12} />
      <span>{isPositive ? `+${amount}` : amount} EXP</span>
    </span>
  );
};

export interface HolidayBadgeProps {
  date: string;
  isHoliday: boolean;
  holidayName?: string | null;
  className?: string;
}

function badgeClassForKind(kind: DayTypeKind): string {
  switch (kind) {
    case 'weekday':
      return styles.weekdayBadge;
    case 'saturday':
      return styles.saturdayBadge;
    case 'sunday':
      return styles.sundayBadge;
    case 'publicHoliday':
      return styles.holidayBadge;
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

export const HolidayBadge: React.FC<HolidayBadgeProps> = ({
  date,
  isHoliday,
  holidayName,
  className = '',
}) => {
  const display = getDayTypeDisplay(date, { isHoliday, holidayName });
  const toneClass = badgeClassForKind(display.kind);

  return (
    <span className={`${toneClass} ${className}`} data-day-kind={display.kind}>
      <Icon name="calendar" size={14} />
      <span>{display.label}</span>
    </span>
  );
};

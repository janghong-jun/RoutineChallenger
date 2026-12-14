'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { pushNativeBackHandler } from '@/lib/nativeBack';
import DatePicker from 'react-datepicker';
import { ko } from 'date-fns/locale';
import {
  useAppDispatch,
  useAppSelector,
  goToPreviousDay,
  goToNextDay,
  goToToday,
  setSelectedDate,
} from '@routine-challenger/store';
import { getDayTypeDisplay, shouldShowDayTypeBadge } from '@routine-challenger/core';
import { HolidayBadge, Icon } from '@routine-challenger/ui';
import { formatDateLabelA11y } from '@/lib/formatDateA11y';
import { lockPageScroll } from '../../hooks/useModalAccessibility';
import styles from './DateNavigator.module.scss';

const MOBILE_MEDIA_QUERY = '(max-width: 640px)';

const ReadOnlyDateInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentPropsWithoutRef<'input'>
>((props, ref) => <input {...props} ref={ref} readOnly />);
ReadOnlyDateInput.displayName = 'ReadOnlyDateInput';

const subscribeToMobileLayout = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
};

const getIsMobileLayout = () => window.matchMedia(MOBILE_MEDIA_QUERY).matches;
const getServerMobileLayout = () => false;

/** 표시·입력 공통 (월·일 2자리 고정 → 너비 흔들림 방지) */
const DATE_DISPLAY_FORMAT = 'yyyy년 MM월 dd일';

const formatCalendarYearMonth = (date: Date): string =>
  `${date.getFullYear()}년 ${String(date.getMonth() + 1).padStart(2, '0')}월`;

export const DateNavigator: React.FC = () => {
  const isMobileLayout = useSyncExternalStore(
    subscribeToMobileLayout,
    getIsMobileLayout,
    getServerMobileLayout
  );
  const dispatch = useAppDispatch();
  const { selectedDate, todayDate, isHoliday, holidayName } = useAppSelector(state => state.date);
  const datePickerRef = useRef<DatePicker | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const unlockPageScrollRef = useRef<(() => void) | null>(null);
  const restoreInputFocusRef = useRef(false);

  useEffect(() => {
    return () => {
      unlockPageScrollRef.current?.();
      unlockPageScrollRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!calendarOpen) return;

    return pushNativeBackHandler(() => {
      datePickerRef.current?.setOpen(false);
      return true;
    });
  }, [calendarOpen]);

  const [year, month, day] = selectedDate.split('-').map(Number);
  const selectedDateValue = new Date(year, month - 1, day);
  const dayNames = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const weekdayIndex = selectedDateValue.getDay();
  const isToday = selectedDate === todayDate;
  const dayType = getDayTypeDisplay(selectedDate, { isHoliday, holidayName });
  const showDayTypeBadge = shouldShowDayTypeBadge(dayType);

  return (
    <nav className={styles.container} aria-label="날짜 탐색">
      <div className={styles.toolbar}>
        <button
          type="button"
          className={styles.navButton}
          onClick={() => dispatch(goToPreviousDay())}
          aria-label="이전 날짜로 이동"
        >
          <Icon name="chevron-left" size={18} />
        </button>

        <div
          className={styles.dateCenter}
          onKeyDownCapture={event => {
            if (calendarOpen && event.key === 'Escape') {
              restoreInputFocusRef.current = true;
            }
          }}
        >
          <div className={styles.dateTitle} role="heading" aria-level={2}>
            <DatePicker
              ref={datePickerRef}
              customInput={<ReadOnlyDateInput />}
              className={`${styles.dateMain} ${styles.datePicker}`}
              selected={selectedDateValue}
              onChange={(date: Date | null) => {
                if (!date) return;
                const dateString = [
                  date.getFullYear(),
                  String(date.getMonth() + 1).padStart(2, '0'),
                  String(date.getDate()).padStart(2, '0'),
                ].join('-');
                dispatch(setSelectedDate(dateString));
              }}
              dateFormat={DATE_DISPLAY_FORMAT}
              locale={ko}
              calendarStartDay={0}
              calendarClassName={styles.calendar}
              popperClassName={styles.calendarPopper}
              popperPlacement="bottom"
              popperProps={{ strategy: 'fixed' }}
              calendarIconClassName={styles.calendarIcon}
              ariaLabel={`${formatDateLabelA11y(selectedDate)}, 달력에서 날짜 변경`}
              ariaDescribedBy="date-nav-weekday"
              showPopperArrow={false}
              withPortal={isMobileLayout}
              onCalendarOpen={() => {
                setCalendarOpen(true);
                unlockPageScrollRef.current?.();
                unlockPageScrollRef.current = lockPageScroll();
                requestAnimationFrame(() => {
                  document
                    .querySelector<HTMLElement>(
                      `.${styles.calendar} .react-datepicker__day[tabindex="0"]`
                    )
                    ?.focus({ preventScroll: true });
                });
              }}
              onCalendarClose={() => {
                setCalendarOpen(false);
                unlockPageScrollRef.current?.();
                unlockPageScrollRef.current = null;
                if (!restoreInputFocusRef.current) return;
                restoreInputFocusRef.current = false;
                requestAnimationFrame(() => datePickerRef.current?.setFocus());
              }}
              renderDayContents={dayOfMonth => (
                <span className={styles.dayLabel}>{dayOfMonth}</span>
              )}
              renderCustomHeader={({ date, decreaseMonth, increaseMonth }) => (
                <div className={styles.calendarHeader}>
                  <button
                    type="button"
                    className={styles.calendarNavButton}
                    onClick={decreaseMonth}
                    aria-label="이전 달"
                  >
                    <Icon name="chevron-left" size={16} />
                  </button>
                  <p className={styles.calendarMonth} aria-live="polite">
                    {formatCalendarYearMonth(date)}
                  </p>
                  <button
                    type="button"
                    className={styles.calendarNavButton}
                    onClick={increaseMonth}
                    aria-label="다음 달"
                  >
                    <Icon name="chevron-right" size={16} />
                  </button>
                </div>
              )}
            />
          </div>
          <p className={styles.dateMeta}>
            <span
              id="date-nav-weekday"
              className={styles.weekday}
              data-weekend={weekdayIndex === 0 ? 'sun' : weekdayIndex === 6 ? 'sat' : undefined}
            >
              {dayNames[weekdayIndex]}
            </span>
            {showDayTypeBadge && (
              <>
                <span className={styles.metaDivider} aria-hidden="true">
                  ·
                </span>
                <HolidayBadge date={selectedDate} isHoliday={isHoliday} holidayName={holidayName} />
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          className={styles.navButton}
          onClick={() => dispatch(goToNextDay())}
          aria-label="다음 날짜로 이동"
        >
          <Icon name="chevron-right" size={18} />
        </button>

        <button
          type="button"
          className={styles.todayButton}
          onClick={() => dispatch(goToToday())}
          aria-label={isToday ? '오늘 날짜를 보고 있습니다' : '오늘로 돌아가기'}
          aria-current={isToday ? 'date' : undefined}
          disabled={isToday}
        >
          오늘
        </button>
      </div>
    </nav>
  );
};

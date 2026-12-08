import { getDayOfWeekFromDateString } from './routineScheduler';

export type DayTypeKind = 'weekday' | 'saturday' | 'sunday' | 'publicHoliday';

export interface DayTypeDisplay {
  kind: DayTypeKind;
  /** 날짜 유형 배지·짧은 표기 */
  label: string;
  /** 접근성 보조 설명(주간 선택 등) */
  a11ySuffix: string;
}

const WEEKEND_REST_NAMES = new Set(['토요일', '일요일', '토요일 휴식일', '일요일 휴식일']);

function isWeekendRestLabel(name: string): boolean {
  return name.length === 0 || WEEKEND_REST_NAMES.has(name);
}

/**
 * 평일·토요일·일요일·공휴일 표기 (EXP 정책의 「평일」 vs 휴식일 구분용 UI 라벨)
 */
export function getDayTypeDisplay(
  dateString: string,
  options: { isHoliday: boolean; holidayName?: string | null }
): DayTypeDisplay {
  if (!options.isHoliday) {
    return { kind: 'weekday', label: '평일', a11ySuffix: '평일' };
  }

  const name = options.holidayName?.trim() ?? '';
  const dayOfWeek = getDayOfWeekFromDateString(dateString);

  if (dayOfWeek === 6) {
    if (isWeekendRestLabel(name)) {
      return { kind: 'saturday', label: '토요일', a11ySuffix: '토요일' };
    }
    return {
      kind: 'saturday',
      label: name,
      a11ySuffix: `${name}, 토요일`,
    };
  }

  if (dayOfWeek === 0) {
    if (isWeekendRestLabel(name)) {
      return { kind: 'sunday', label: '일요일', a11ySuffix: '일요일' };
    }
    return {
      kind: 'sunday',
      label: name,
      a11ySuffix: `${name}, 일요일`,
    };
  }

  return {
    kind: 'publicHoliday',
    label: name || '공휴일',
    a11ySuffix: name ? `${name}, 공휴일` : '공휴일',
  };
}

/** 요일 이름 옆에 유형 배지를 함께 쓸지 (평일 기본 표기와 토·일 휴식 표기는 숨김) */
export function shouldShowDayTypeBadge(display: DayTypeDisplay): boolean {
  if (display.kind === 'weekday') {
    return false;
  }
  if (display.kind === 'publicHoliday') {
    return true;
  }
  return !WEEKEND_REST_NAMES.has(display.label);
}

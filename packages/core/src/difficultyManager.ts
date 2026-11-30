import { DifficultyLevel, Routine, RoutineRecord } from '@routine-challenger/types';

export function resolveTodayEffectiveDifficulty(
  routine: Routine,
  today: string,
  todayRecord?: RoutineRecord | null,
  todayDayDifficulty?: DifficultyLevel | null
): DifficultyLevel {
  return resolveDifficultyForDate({
    routine,
    date: today,
    today,
    record: todayRecord,
    dayDifficulty: todayDayDifficulty ?? null,
  });
}

export function resolveDifficultyForDate(params: {
  routine: Routine;
  date: string;
  today: string;
  record?: RoutineRecord | null;
  dayDifficulty?: DifficultyLevel | null;
  /** 미래 미리보기 전용 — 오늘 effective Lv (일별 계획과 무관) */
  todayEffectiveLevel?: DifficultyLevel;
}): DifficultyLevel {
  if (params.record?.difficultyLevel != null) {
    return params.record.difficultyLevel;
  }
  /** 미래만 오늘 Lv와 동기화(미리보기). 과거·오늘은 일별 계획 사용 */
  if (params.date > params.today) {
    return params.todayEffectiveLevel ?? params.routine.difficultyLevel;
  }
  if (params.dayDifficulty != null) {
    return params.dayDifficulty;
  }
  if (params.date === params.today) {
    return params.routine.difficultyLevel;
  }
  return params.routine.difficultyLevel;
}

/** 날짜별 난이도·목표 (기록 > 미래는 오늘 Lv 미리보기 > 그 외 일별 계획 > 루틴 기본 Lv) */
export function resolveRoutinePracticeSnapshot(
  routine: Routine,
  date: string,
  today: string,
  record?: RoutineRecord | null,
  dayDifficulty?: DifficultyLevel | null,
  todayEffectiveLevel?: DifficultyLevel
): { difficultyLevel: DifficultyLevel; targetValue: number } {
  const difficultyLevel = resolveDifficultyForDate({
    routine,
    date,
    today,
    record,
    dayDifficulty,
    todayEffectiveLevel,
  });
  const targetValue =
    record?.targetValue ?? (record?.completed ? record.actualValue : routine.targetValue);
  return { difficultyLevel, targetValue };
}

/** 오늘 등 일별 계획이 없을 때 직전 날짜 계획 → 없으면 루틴 생성 시 Lv */
export function resolveDayDifficultySeed(
  routine: Routine,
  date: string,
  priorPlans: Array<{ date: string; difficultyLevel: DifficultyLevel }>
): DifficultyLevel {
  const latest = priorPlans
    .filter(p => p.date < date)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return latest?.difficultyLevel ?? routine.difficultyLevel;
}

export interface DifficultyTierInfo {
  level: DifficultyLevel;
  name: string;
  badge: string;
}

export const DIFFICULTY_TIERS: Record<DifficultyLevel, DifficultyTierInfo> = {
  1: { level: 1, name: '입문', badge: '🌱' },
  2: { level: 2, name: '초급', badge: '⭐' },
  3: { level: 3, name: '중급', badge: '🌟' },
  4: { level: 4, name: '상급', badge: '🔥' },
  5: { level: 5, name: '마스터', badge: '👑' },
};

export type RoutineCategory = 'EXERCISE' | 'LEARNING' | 'SELF_CARE' | 'HABIT';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export type TargetType = 'TIME' | 'COUNT';

export type RoutineFrequency = 'DAILY' | 'WEEKDAYS' | 'WEEKENDS' | 'WEEKLY_DAYS';

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0: Sunday, 1: Monday, ... 6: Saturday

export type RoutineStatus = 'ACTIVE' | 'PAUSED' | 'DELETED';

/** `@routine-challenger/ui` IconName 문자열 */
export type RoutineIconName = string;

export interface Routine {
  id: string;
  title: string;
  description?: string;
  /** 미지정 시 카테고리 기본 아이콘 사용 */
  iconName?: RoutineIconName;
  category: RoutineCategory;
  difficultyLevel: DifficultyLevel;
  targetType: TargetType;
  targetValue: number; // e.g., minutes (30) or reps (50)
  targetUnit: string; // e.g., '분', '회', '쪽'
  frequencyType: RoutineFrequency;
  targetDaysOfWeek: DayOfWeek[]; // e.g. [1, 2, 3, 4, 5] for Mon-Fri
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  status: RoutineStatus;
  /** 오늘만 일시중지한 날짜 목록. 해당 날짜만 예정·마감 집계에서 제외한다. */
  pausedDates?: string[];
  /** 삭제한 날짜부터 예정에서 제외하며, 과거 일정과 기록은 보존한다. */
  deletedFromDate?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface CreateRoutineInput {
  title: string;
  description?: string;
  iconName?: RoutineIconName;
  category: RoutineCategory;
  difficultyLevel?: DifficultyLevel;
  targetType: TargetType;
  targetValue: number;
  targetUnit?: string;
  frequencyType: RoutineFrequency;
  targetDaysOfWeek?: DayOfWeek[];
  startDate?: string;
  endDate?: string;
}

export interface UpdateRoutineInput {
  id: string;
  title?: string;
  description?: string;
  category?: RoutineCategory;
  difficultyLevel?: DifficultyLevel;
  targetType?: TargetType;
  targetValue?: number;
  targetUnit?: string;
  frequencyType?: RoutineFrequency;
  targetDaysOfWeek?: DayOfWeek[];
  status?: RoutineStatus;
  endDate?: string;
}

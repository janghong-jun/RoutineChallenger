import { DifficultyLevel } from './routine';

export interface RoutineRecord {
  id: string; // `${routineId}_${date}`
  routineId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  actualValue: number;
  expGained: number;
  expDeducted: number;
  isHoliday: boolean;
  /** 실천·마감 당시 난이도 스냅샷 (없으면 구버전 기록) */
  difficultyLevel?: DifficultyLevel;
  /** 해당 날짜 적용 목표 수치 스냅샷 */
  targetValue?: number;
  note?: string;
  completedAt?: string; // ISO string
}

export interface ToggleRecordInput {
  routineId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  actualValue?: number;
  isHoliday?: boolean;
}

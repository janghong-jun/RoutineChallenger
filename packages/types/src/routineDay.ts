import { DifficultyLevel } from './routine';

/** 날짜별 루틴 난이도(완료 전·미래 예정). id = `${routineId}_${date}` */
export interface RoutineDayDifficulty {
  id: string;
  routineId: string;
  date: string;
  difficultyLevel: DifficultyLevel;
}

export interface IRoutineDayDifficultyRepository {
  getAll(): Promise<RoutineDayDifficulty[]>;
  get(routineId: string, date: string): Promise<RoutineDayDifficulty | undefined>;
  upsert(item: RoutineDayDifficulty): Promise<void>;
  delete(routineId: string, date: string): Promise<void>;
}

/** 날짜별 루틴 표시 순서. id = date */
export interface RoutineDayOrder {
  id: string;
  date: string;
  routineIds: string[];
}

export interface IRoutineDayOrderRepository {
  getAll(): Promise<RoutineDayOrder[]>;
  get(date: string): Promise<RoutineDayOrder | undefined>;
  upsert(item: RoutineDayOrder): Promise<void>;
  delete(date: string): Promise<void>;
}

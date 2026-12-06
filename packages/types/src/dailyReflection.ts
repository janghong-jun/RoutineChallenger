/** 날짜(YYYY-MM-DD)당 하나의 하루 소감 */
export interface DailyReflection {
  date: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface IDailyReflectionRepository {
  getByDate(date: string): Promise<DailyReflection | undefined>;
  getAll(): Promise<DailyReflection[]>;
  save(reflection: DailyReflection): Promise<void>;
  delete(date: string): Promise<void>;
}

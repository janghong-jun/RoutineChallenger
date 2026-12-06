import { Routine } from './routine';
import { RoutineRecord } from './record';
import { ExpHistory } from './exp';
import { UserProfile } from './title';
import { Holiday } from './holiday';
import { UserRoutineTemplate } from './template';
import { RoutineDayDifficulty, RoutineDayOrder } from './routineDay';
import { DailyReflection } from './dailyReflection';

export interface IRoutineRepository {
  getAll(): Promise<Routine[]>;
  getById(id: string): Promise<Routine | undefined>;
  create(routine: Routine): Promise<void>;
  update(routine: Routine): Promise<void>;
  delete(id: string, fromDate: string): Promise<void>;
}

export interface IRecordRepository {
  getByDate(date: string): Promise<RoutineRecord[]>;
  getAll(): Promise<RoutineRecord[]>;
  getRecord(routineId: string, date: string): Promise<RoutineRecord | undefined>;
  save(record: RoutineRecord): Promise<void>;
  delete(routineId: string, date: string): Promise<void>;
}

export interface IExpRepository {
  getAll(): Promise<ExpHistory[]>;
  getByDate(date: string): Promise<ExpHistory[]>;
  getByRoutineAndDate(routineId: string, date: string): Promise<ExpHistory[]>;
  add(history: ExpHistory): Promise<void>;
}

export interface IUserProfileRepository {
  get(): Promise<UserProfile | undefined>;
  save(profile: UserProfile): Promise<void>;
}

export interface IHolidayRepository {
  getAll(): Promise<Holiday[]>;
  getByYear(year: number): Promise<Holiday[]>;
  addCustomHoliday(holiday: Holiday): Promise<void>;
}

export interface IUserRoutineTemplateRepository {
  getAll(): Promise<UserRoutineTemplate[]>;
  create(template: UserRoutineTemplate): Promise<void>;
  update(template: UserRoutineTemplate): Promise<void>;
  delete(templateId: string): Promise<void>;
}

export interface AppDataSnapshot {
  schemaVersion: 1 | 2 | 3 | 4;
  routines: Routine[];
  records: RoutineRecord[];
  expHistory: ExpHistory[];
  userProfile: UserProfile | null;
  customHolidays: Holiday[];
  userRoutineTemplates?: UserRoutineTemplate[];
  routineDayDifficulties?: RoutineDayDifficulty[];
  routineDayOrders?: RoutineDayOrder[];
  /** schema 4: 일별 하루 소감 (구버전 JSON에는 없을 수 있음) */
  dailyReflections?: DailyReflection[];
}

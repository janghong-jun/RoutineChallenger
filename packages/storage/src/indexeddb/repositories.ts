import {
  ExpHistory,
  Holiday,
  IExpRepository,
  IHolidayRepository,
  IRecordRepository,
  IRoutineRepository,
  IUserProfileRepository,
  IUserRoutineTemplateRepository,
  IRoutineDayDifficultyRepository,
  Routine,
  RoutineRecord,
  RoutineDayDifficulty,
  IRoutineDayOrderRepository,
  IDailyReflectionRepository,
  RoutineDayOrder,
  DailyReflection,
  UserProfile,
  UserRoutineTemplate,
} from '@routine-challenger/types';
import { getHolidaysForYear, HOLIDAYS_BY_YEAR } from '@routine-challenger/data';
import { getDatabase } from './db';

export class IndexedDbRoutineRepository implements IRoutineRepository {
  async getAll(): Promise<Routine[]> {
    return (await getDatabase()).getAll('routines');
  }

  async getById(id: string): Promise<Routine | undefined> {
    return (await getDatabase()).get('routines', id);
  }

  async create(routine: Routine): Promise<void> {
    await (await getDatabase()).put('routines', routine);
  }

  async update(routine: Routine): Promise<void> {
    await (await getDatabase()).put('routines', routine);
  }

  async delete(id: string, fromDate: string): Promise<void> {
    const db = await getDatabase();
    const routine = await db.get('routines', id);
    if (routine) {
      routine.status = 'ACTIVE';
      routine.deletedFromDate = fromDate;
      routine.updatedAt = new Date().toISOString();
      await db.put('routines', routine);
    }
  }
}

export class IndexedDbRecordRepository implements IRecordRepository {
  async getByDate(date: string): Promise<RoutineRecord[]> {
    return (await getDatabase()).getAllFromIndex('records', 'by-date', date);
  }

  async getAll(): Promise<RoutineRecord[]> {
    return (await getDatabase()).getAll('records');
  }

  async getRecord(routineId: string, date: string): Promise<RoutineRecord | undefined> {
    return (await getDatabase()).get('records', `${routineId}_${date}`);
  }

  async save(record: RoutineRecord): Promise<void> {
    await (await getDatabase()).put('records', record);
  }

  async delete(routineId: string, date: string): Promise<void> {
    await (await getDatabase()).delete('records', `${routineId}_${date}`);
  }
}

export class IndexedDbExpRepository implements IExpRepository {
  async getAll(): Promise<ExpHistory[]> {
    return (await getDatabase()).getAll('exp_history');
  }

  async getByDate(date: string): Promise<ExpHistory[]> {
    return (await getDatabase()).getAllFromIndex('exp_history', 'by-date', date);
  }

  async getByRoutineAndDate(routineId: string, date: string): Promise<ExpHistory[]> {
    const items = await (
      await getDatabase()
    ).getAllFromIndex('exp_history', 'by-routine', routineId);
    return items.filter(item => item.date === date);
  }

  async add(history: ExpHistory): Promise<void> {
    await (await getDatabase()).put('exp_history', history);
  }
}

export class IndexedDbUserProfileRepository implements IUserProfileRepository {
  async get(): Promise<UserProfile | undefined> {
    return (await getDatabase()).get('user_profile', 'current_user_profile');
  }

  async save(profile: UserProfile): Promise<void> {
    await (
      await getDatabase()
    ).put('user_profile', {
      ...profile,
      id: 'current_user_profile',
      updatedAt: new Date().toISOString(),
    });
  }
}

export class IndexedDbHolidayRepository implements IHolidayRepository {
  async getAll(): Promise<Holiday[]> {
    const custom = await (await getDatabase()).getAll('custom_holidays');
    const years = Object.keys(HOLIDAYS_BY_YEAR).map(Number);
    const base = years.flatMap(year => getHolidaysForYear(year, custom));
    return Array.from(
      new Map([...base, ...custom].map(holiday => [holiday.date, holiday])).values()
    ).sort((a, b) => a.date.localeCompare(b.date));
  }

  async getByYear(year: number): Promise<Holiday[]> {
    const custom = await (await getDatabase()).getAll('custom_holidays');
    return getHolidaysForYear(year, custom);
  }

  async addCustomHoliday(holiday: Holiday): Promise<void> {
    await (await getDatabase()).put('custom_holidays', { ...holiday, isCustom: true });
  }
}

export class IndexedDbRoutineDayDifficultyRepository implements IRoutineDayDifficultyRepository {
  async getAll(): Promise<RoutineDayDifficulty[]> {
    return (await getDatabase()).getAll('routine_day_difficulties');
  }

  async get(routineId: string, date: string): Promise<RoutineDayDifficulty | undefined> {
    return (await getDatabase()).get('routine_day_difficulties', `${routineId}_${date}`);
  }

  async upsert(item: RoutineDayDifficulty): Promise<void> {
    await (await getDatabase()).put('routine_day_difficulties', item);
  }

  async delete(routineId: string, date: string): Promise<void> {
    await (await getDatabase()).delete('routine_day_difficulties', `${routineId}_${date}`);
  }
}

export class IndexedDbRoutineDayOrderRepository implements IRoutineDayOrderRepository {
  async getAll(): Promise<RoutineDayOrder[]> {
    return (await getDatabase()).getAll('routine_day_orders');
  }

  async get(date: string): Promise<RoutineDayOrder | undefined> {
    return (await getDatabase()).get('routine_day_orders', date);
  }

  async upsert(item: RoutineDayOrder): Promise<void> {
    await (await getDatabase()).put('routine_day_orders', item);
  }

  async delete(date: string): Promise<void> {
    await (await getDatabase()).delete('routine_day_orders', date);
  }
}

export class IndexedDbDailyReflectionRepository implements IDailyReflectionRepository {
  async getByDate(date: string): Promise<DailyReflection | undefined> {
    return (await getDatabase()).get('daily_reflections', date);
  }

  async getAll(): Promise<DailyReflection[]> {
    return (await getDatabase()).getAll('daily_reflections');
  }

  async save(reflection: DailyReflection): Promise<void> {
    await (await getDatabase()).put('daily_reflections', reflection);
  }

  async delete(date: string): Promise<void> {
    await (await getDatabase()).delete('daily_reflections', date);
  }
}

export class IndexedDbUserRoutineTemplateRepository implements IUserRoutineTemplateRepository {
  async getAll(): Promise<UserRoutineTemplate[]> {
    const items = await (await getDatabase()).getAll('user_routine_templates');
    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async create(template: UserRoutineTemplate): Promise<void> {
    await (await getDatabase()).put('user_routine_templates', template);
  }

  async update(template: UserRoutineTemplate): Promise<void> {
    await (await getDatabase()).put('user_routine_templates', template);
  }

  async delete(templateId: string): Promise<void> {
    await (await getDatabase()).delete('user_routine_templates', templateId);
  }
}

export async function replaceDatabaseData(snapshot: {
  routines: Routine[];
  records: RoutineRecord[];
  expHistory: ExpHistory[];
  userProfile: UserProfile | null;
  customHolidays: Holiday[];
  userRoutineTemplates?: UserRoutineTemplate[];
  routineDayDifficulties?: RoutineDayDifficulty[];
  routineDayOrders?: RoutineDayOrder[];
  dailyReflections?: DailyReflection[];
}): Promise<void> {
  const db = await getDatabase();
  const tx = db.transaction(
    [
      'routines',
      'records',
      'exp_history',
      'user_profile',
      'custom_holidays',
      'user_routine_templates',
      'routine_day_difficulties',
      'routine_day_orders',
      'daily_reflections',
    ],
    'readwrite'
  );
  const routines = tx.objectStore('routines');
  const records = tx.objectStore('records');
  const expHistory = tx.objectStore('exp_history');
  const profiles = tx.objectStore('user_profile');
  const holidays = tx.objectStore('custom_holidays');
  const userTemplates = tx.objectStore('user_routine_templates');
  const templates = snapshot.userRoutineTemplates ?? [];
  const dayDifficulties = tx.objectStore('routine_day_difficulties');
  const dayDifficultyItems = snapshot.routineDayDifficulties ?? [];
  const dayOrders = tx.objectStore('routine_day_orders');
  const dayOrderItems = snapshot.routineDayOrders ?? [];
  const dailyReflectionsStore = tx.objectStore('daily_reflections');
  const dailyReflectionItems = snapshot.dailyReflections ?? [];

  await Promise.all([
    routines.clear(),
    ...snapshot.routines.map(routine => routines.put(routine)),
    records.clear(),
    ...snapshot.records.map(record => records.put(record)),
    expHistory.clear(),
    ...snapshot.expHistory.map(item => expHistory.put(item)),
    profiles.clear(),
    ...(snapshot.userProfile ? [profiles.put(snapshot.userProfile)] : []),
    holidays.clear(),
    ...snapshot.customHolidays.map(holiday => holidays.put(holiday)),
    userTemplates.clear(),
    ...templates.map(template => userTemplates.put(template)),
    dayDifficulties.clear(),
    ...dayDifficultyItems.map(item => dayDifficulties.put(item)),
    dayOrders.clear(),
    ...dayOrderItems.map(item => dayOrders.put(item)),
    dailyReflectionsStore.clear(),
    ...dailyReflectionItems.map(item => dailyReflectionsStore.put(item)),
  ]);
  await tx.done;
}

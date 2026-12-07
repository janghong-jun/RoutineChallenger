import { isAppDataSnapshot } from '@routine-challenger/core';
import {
  AppDataSnapshot,
  IRoutineRepository,
  IRecordRepository,
  IExpRepository,
  IUserProfileRepository,
  IHolidayRepository,
  IUserRoutineTemplateRepository,
  IRoutineDayDifficultyRepository,
  IRoutineDayOrderRepository,
  IDailyReflectionRepository,
  UserRoutineTemplate,
  RoutineDayDifficulty,
  RoutineDayOrder,
  DailyReflection,
} from '@routine-challenger/types';
import {
  IndexedDbExpRepository,
  IndexedDbHolidayRepository,
  IndexedDbRecordRepository,
  IndexedDbRoutineRepository,
  IndexedDbUserProfileRepository,
  IndexedDbUserRoutineTemplateRepository,
  IndexedDbRoutineDayDifficultyRepository,
  IndexedDbRoutineDayOrderRepository,
  IndexedDbDailyReflectionRepository,
  replaceDatabaseData,
} from './indexeddb/repositories';
import { getDatabase } from './indexeddb/db';

export * from './indexeddb/db';
export * from './indexeddb/repositories';
export {
  isAppDataSnapshot,
  parseAppDataSnapshot,
  SNAPSHOT_IMPORT_POLICY,
} from '@routine-challenger/core';

export interface StorageContainer {
  routines: IRoutineRepository;
  records: IRecordRepository;
  exp: IExpRepository;
  userProfile: IUserProfileRepository;
  holidays: IHolidayRepository;
  userRoutineTemplates: IUserRoutineTemplateRepository;
  routineDayDifficulties: IRoutineDayDifficultyRepository;
  routineDayOrders: IRoutineDayOrderRepository;
  dailyReflections: IDailyReflectionRepository;
  exportSnapshot(): Promise<AppDataSnapshot>;
  importSnapshot(snapshot: AppDataSnapshot): Promise<void>;
}

function normalizeSnapshotForImport(snapshot: AppDataSnapshot): {
  routines: AppDataSnapshot['routines'];
  records: AppDataSnapshot['records'];
  expHistory: AppDataSnapshot['expHistory'];
  userProfile: AppDataSnapshot['userProfile'];
  customHolidays: AppDataSnapshot['customHolidays'];
  userRoutineTemplates: UserRoutineTemplate[];
  routineDayDifficulties: RoutineDayDifficulty[];
  routineDayOrders: RoutineDayOrder[];
  dailyReflections: DailyReflection[];
} {
  return {
    routines: snapshot.routines,
    records: snapshot.records,
    expHistory: snapshot.expHistory,
    userProfile: snapshot.userProfile,
    customHolidays: snapshot.customHolidays,
    userRoutineTemplates: snapshot.userRoutineTemplates ?? [],
    routineDayDifficulties: snapshot.routineDayDifficulties ?? [],
    routineDayOrders: snapshot.routineDayOrders ?? [],
    dailyReflections: snapshot.dailyReflections ?? [],
  };
}

let activeStorageContainer: StorageContainer | null = null;

export function getStorageContainer(): StorageContainer {
  if (!activeStorageContainer) {
    const routines = new IndexedDbRoutineRepository();
    const records = new IndexedDbRecordRepository();
    const exp = new IndexedDbExpRepository();
    const userProfile = new IndexedDbUserProfileRepository();
    const holidays = new IndexedDbHolidayRepository();
    const userRoutineTemplates = new IndexedDbUserRoutineTemplateRepository();
    const routineDayDifficulties = new IndexedDbRoutineDayDifficultyRepository();
    const routineDayOrders = new IndexedDbRoutineDayOrderRepository();
    const dailyReflections = new IndexedDbDailyReflectionRepository();

    activeStorageContainer = {
      routines,
      records,
      exp,
      userProfile,
      holidays,
      userRoutineTemplates,
      routineDayDifficulties,
      routineDayOrders,
      dailyReflections,
      async exportSnapshot() {
        const [
          allRoutines,
          allRecords,
          expHistory,
          profile,
          customHolidays,
          savedTemplates,
          dayDifficulties,
          dayOrders,
          reflections,
        ] = await Promise.all([
          routines.getAll(),
          records.getAll(),
          exp.getAll(),
          userProfile.get(),
          (await getDatabase()).getAll('custom_holidays'),
          userRoutineTemplates.getAll(),
          routineDayDifficulties.getAll(),
          routineDayOrders.getAll(),
          dailyReflections.getAll(),
        ]);
        return {
          schemaVersion: 4,
          routines: allRoutines,
          records: allRecords,
          expHistory,
          userProfile: profile ?? null,
          customHolidays,
          userRoutineTemplates: savedTemplates,
          routineDayDifficulties: dayDifficulties,
          routineDayOrders: dayOrders,
          dailyReflections: reflections,
        };
      },
      async importSnapshot(snapshot) {
        if (!isAppDataSnapshot(snapshot)) {
          throw new Error('가져올 JSON 데이터의 형식이 올바르지 않습니다.');
        }
        await replaceDatabaseData(normalizeSnapshotForImport(snapshot));
      },
    };
  }
  return activeStorageContainer;
}

export function setStorageContainer(customContainer: StorageContainer): void {
  activeStorageContainer = customContainer;
}

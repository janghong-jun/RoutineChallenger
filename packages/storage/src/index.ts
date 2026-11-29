import {
  AppDataSnapshot,
  IRoutineRepository,
  IRecordRepository,
  IExpRepository,
  IUserProfileRepository,
  IHolidayRepository,
  IUserRoutineTemplateRepository,
  UserRoutineTemplate,
} from '@routine-challenger/types';
import {
  IndexedDbExpRepository,
  IndexedDbHolidayRepository,
  IndexedDbRecordRepository,
  IndexedDbRoutineRepository,
  IndexedDbUserProfileRepository,
  IndexedDbUserRoutineTemplateRepository,
  replaceDatabaseData,
} from './indexeddb/repositories';
import { getDatabase } from './indexeddb/db';

export * from './indexeddb/db';
export * from './indexeddb/repositories';

export interface StorageContainer {
  routines: IRoutineRepository;
  records: IRecordRepository;
  exp: IExpRepository;
  userProfile: IUserProfileRepository;
  holidays: IHolidayRepository;
  userRoutineTemplates: IUserRoutineTemplateRepository;
  exportSnapshot(): Promise<AppDataSnapshot>;
  importSnapshot(snapshot: AppDataSnapshot): Promise<void>;
}

export function isAppDataSnapshot(value: unknown): value is AppDataSnapshot {
  if (!value || typeof value !== 'object') return false;
  const snapshot = value as Partial<AppDataSnapshot>;
  const versionOk = snapshot.schemaVersion === 1 || snapshot.schemaVersion === 2;
  const templatesOk =
    snapshot.userRoutineTemplates === undefined || Array.isArray(snapshot.userRoutineTemplates);
  return (
    versionOk &&
    templatesOk &&
    Array.isArray(snapshot.routines) &&
    Array.isArray(snapshot.records) &&
    Array.isArray(snapshot.expHistory) &&
    Array.isArray(snapshot.customHolidays) &&
    (snapshot.userProfile === null || typeof snapshot.userProfile === 'object')
  );
}

function normalizeSnapshotForImport(snapshot: AppDataSnapshot): {
  routines: AppDataSnapshot['routines'];
  records: AppDataSnapshot['records'];
  expHistory: AppDataSnapshot['expHistory'];
  userProfile: AppDataSnapshot['userProfile'];
  customHolidays: AppDataSnapshot['customHolidays'];
  userRoutineTemplates: UserRoutineTemplate[];
} {
  return {
    routines: snapshot.routines,
    records: snapshot.records,
    expHistory: snapshot.expHistory,
    userProfile: snapshot.userProfile,
    customHolidays: snapshot.customHolidays,
    userRoutineTemplates: snapshot.userRoutineTemplates ?? [],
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

    activeStorageContainer = {
      routines,
      records,
      exp,
      userProfile,
      holidays,
      userRoutineTemplates,
      async exportSnapshot() {
        const [allRoutines, allRecords, expHistory, profile, customHolidays, savedTemplates] =
          await Promise.all([
            routines.getAll(),
            records.getAll(),
            exp.getAll(),
            userProfile.get(),
            (await getDatabase()).getAll('custom_holidays'),
            userRoutineTemplates.getAll(),
          ]);
        return {
          schemaVersion: 2,
          routines: allRoutines,
          records: allRecords,
          expHistory,
          userProfile: profile ?? null,
          customHolidays,
          userRoutineTemplates: savedTemplates,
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

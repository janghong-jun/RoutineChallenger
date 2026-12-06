import { DBSchema, IDBPDatabase, openDB } from 'idb';
import {
  ExpHistory,
  Holiday,
  Routine,
  RoutineRecord,
  UserProfile,
  UserRoutineTemplate,
  RoutineDayDifficulty,
  RoutineDayOrder,
  DailyReflection,
} from '@routine-challenger/types';

export interface RoutineChallengerDB extends DBSchema {
  routines: {
    key: string;
    value: Routine;
    indexes: {
      'by-category': string;
      'by-status': string;
    };
  };
  records: {
    key: string;
    value: RoutineRecord;
    indexes: {
      'by-routine': string;
      'by-date': string;
    };
  };
  exp_history: {
    key: string;
    value: ExpHistory;
    indexes: {
      'by-routine': string;
      'by-date': string;
    };
  };
  user_profile: {
    key: string;
    value: UserProfile;
  };
  custom_holidays: {
    key: string;
    value: Holiday;
  };
  user_routine_templates: {
    key: string;
    value: UserRoutineTemplate;
  };
  routine_day_difficulties: {
    key: string;
    value: RoutineDayDifficulty;
    indexes: {
      'by-routine': string;
      'by-date': string;
    };
  };
  routine_day_orders: {
    key: string;
    value: RoutineDayOrder;
    indexes: {
      'by-date': string;
    };
  };
  daily_reflections: {
    key: string;
    value: DailyReflection;
  };
}

const DB_NAME = 'routine_challenger_db';
const DB_VERSION = 5;

let dbPromise: Promise<IDBPDatabase<RoutineChallengerDB>> | null = null;

export function getDatabase(): Promise<IDBPDatabase<RoutineChallengerDB>> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable outside a browser.'));
  }

  if (!dbPromise) {
    dbPromise = openDB<RoutineChallengerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('routines')) {
          const store = db.createObjectStore('routines', { keyPath: 'id' });
          store.createIndex('by-category', 'category');
          store.createIndex('by-status', 'status');
        }
        if (!db.objectStoreNames.contains('records')) {
          const store = db.createObjectStore('records', { keyPath: 'id' });
          store.createIndex('by-routine', 'routineId');
          store.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('exp_history')) {
          const store = db.createObjectStore('exp_history', { keyPath: 'id' });
          store.createIndex('by-routine', 'routineId');
          store.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('user_profile')) {
          db.createObjectStore('user_profile', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('custom_holidays')) {
          db.createObjectStore('custom_holidays', { keyPath: 'date' });
        }
        if (!db.objectStoreNames.contains('user_routine_templates')) {
          db.createObjectStore('user_routine_templates', { keyPath: 'templateId' });
        }
        if (!db.objectStoreNames.contains('routine_day_difficulties')) {
          const store = db.createObjectStore('routine_day_difficulties', { keyPath: 'id' });
          store.createIndex('by-routine', 'routineId');
          store.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('routine_day_orders')) {
          const store = db.createObjectStore('routine_day_orders', { keyPath: 'id' });
          store.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('daily_reflections')) {
          db.createObjectStore('daily_reflections', { keyPath: 'date' });
        }
      },
    });
  }
  return dbPromise;
}

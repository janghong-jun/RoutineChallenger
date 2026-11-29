import type { StorageContainer } from '../index';

/**
 * Phase 7b: expo-sqlite 기반 Repository 구현 예정.
 * 하이브리드(WebView) 단계에서는 웹 앱이 IndexedDB를 사용합니다.
 */
export const SQLITE_STORAGE_PHASE = '7b' as const;

export async function createSqliteStorageContainer(): Promise<StorageContainer> {
  throw new Error(
    'SQLite 저장소는 아직 구현되지 않았습니다. 하이브리드 1단계는 apps/android WebView를 사용하세요.'
  );
}

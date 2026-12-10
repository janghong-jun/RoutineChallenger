import { parseAppDataSnapshot } from '@routine-challenger/core';
import { getStorageContainer } from '@routine-challenger/storage';
import type { AppDataSnapshot } from '@routine-challenger/types';

import { getSupabaseClient } from '@/lib/supabase/client';
import { toCloudSyncMessage } from '@/lib/supabase/syncErrors';

const TABLE = 'user_app_snapshots';
const LOCAL_SYNC_AT_KEY = 'rc_cloud_snapshot_updated_at';
const CLOUD_USER_KEY = 'rc_cloud_user_id';
export const CLOUD_SYNC_WARNING_KEY = 'rc_cloud_sync_warning';

const EMPTY_SNAPSHOT: AppDataSnapshot = {
  schemaVersion: 4,
  routines: [],
  records: [],
  expHistory: [],
  userProfile: null,
  customHolidays: [],
  userRoutineTemplates: [],
  dailyReflections: [],
};

type RemoteRow = {
  snapshot: unknown;
  updated_at: string;
};

function readLocalSyncAt(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return localStorage.getItem(LOCAL_SYNC_AT_KEY);
}

function writeLocalSyncAt(iso: string): void {
  localStorage.setItem(LOCAL_SYNC_AT_KEY, iso);
}

export function setCloudSyncWarning(message: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  if (message) {
    sessionStorage.setItem(CLOUD_SYNC_WARNING_KEY, message);
  } else {
    sessionStorage.removeItem(CLOUD_SYNC_WARNING_KEY);
  }
}

/** 계정이 바뀌면 이전 사용자의 로컬 캐시(IndexedDB)를 비움 */
async function ensureUserScopedLocalCache(userId: string): Promise<void> {
  const lastUserId = localStorage.getItem(CLOUD_USER_KEY);
  if (lastUserId === userId) {
    return;
  }
  await getStorageContainer().importSnapshot(EMPTY_SNAPSHOT);
  localStorage.removeItem(LOCAL_SYNC_AT_KEY);
  localStorage.setItem(CLOUD_USER_KEY, userId);
}

export function clearCloudUserScope(): void {
  localStorage.removeItem(CLOUD_USER_KEY);
  localStorage.removeItem(LOCAL_SYNC_AT_KEY);
}

async function isLocalDataEmpty(): Promise<boolean> {
  const storage = getStorageContainer();
  const [routines, records, expHistory, profile] = await Promise.all([
    storage.routines.getAll(),
    storage.records.getAll(),
    storage.exp.getAll(),
    storage.userProfile.get(),
  ]);
  return routines.length === 0 && records.length === 0 && expHistory.length === 0 && !profile;
}

/** 세션 스냅샷을 Supabase(계정별 정본)에 업로드 */
export async function pushUserSnapshot(userId: string): Promise<void> {
  const snapshot = await getStorageContainer().exportSnapshot();
  const updatedAt = new Date().toISOString();
  const { error } = await getSupabaseClient().from(TABLE).upsert(
    {
      user_id: userId,
      snapshot,
      updated_at: updatedAt,
    },
    { onConflict: 'user_id' }
  );
  if (error) {
    throw new Error(toCloudSyncMessage(error, 'push'));
  }
  writeLocalSyncAt(updatedAt);
  setCloudSyncWarning(null);
}

async function pullRemoteSnapshot(userId: string): Promise<RemoteRow | null> {
  const { data, error } = await getSupabaseClient()
    .from(TABLE)
    .select('snapshot, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(toCloudSyncMessage(error, 'pull'));
  }
  return data as RemoteRow | null;
}

/**
 * 로그인 직후 동기화.
 * 정본은 Supabase(계정 ID). IndexedDB는 오프라인·성능용 캐시만 사용.
 */
export async function reconcileUserSnapshot(
  userId: string
): Promise<'pulled' | 'pushed' | 'unchanged'> {
  await ensureUserScopedLocalCache(userId);

  const remote = await pullRemoteSnapshot(userId);
  const localEmpty = await isLocalDataEmpty();
  const localSyncAt = readLocalSyncAt();

  if (!remote) {
    if (localEmpty) {
      setCloudSyncWarning(null);
      return 'unchanged';
    }
    await pushUserSnapshot(userId);
    return 'pushed';
  }

  const remoteTime = new Date(remote.updated_at).getTime();
  const localTime = localSyncAt ? new Date(localSyncAt).getTime() : 0;

  if (localEmpty || remoteTime >= localTime) {
    const parsed = parseAppDataSnapshot(remote.snapshot);
    if (!parsed.ok) {
      throw new Error('클라우드에 저장된 데이터 형식이 올바르지 않습니다.');
    }
    await getStorageContainer().importSnapshot(parsed.snapshot);
    writeLocalSyncAt(remote.updated_at);
    setCloudSyncWarning(null);
    return 'pulled';
  }

  await pushUserSnapshot(userId);
  return 'pushed';
}

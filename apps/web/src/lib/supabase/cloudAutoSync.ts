import type { AppStore } from '@routine-challenger/store';

import { pushUserSnapshot, setCloudSyncWarning } from '@/lib/supabase/userDataSync';

const DEBOUNCE_MS = 2500;

let activeUserId: string | null = null;
let paused = true;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let flushInFlight = false;

/** 로그인 직후 초기 로드 중 자동 업로드 방지 */
export function pauseCloudAutoSync(): void {
  paused = true;
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}

async function flushCloudSync(): Promise<void> {
  if (!activeUserId || paused || flushInFlight) {
    return;
  }
  flushInFlight = true;
  try {
    await pushUserSnapshot(activeUserId);
  } catch (error) {
    setCloudSyncWarning(
      error instanceof Error ? error.message : '클라우드 자동 저장에 실패했습니다.'
    );
  } finally {
    flushInFlight = false;
  }
}

function scheduleCloudSync(): void {
  if (paused || !activeUserId) {
    return;
  }
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void flushCloudSync();
  }, DEBOUNCE_MS);
}

/** Redux 상태 변경 후 디바운스 업로드, 탭 숨김 시 즉시 업로드 */
export function startCloudAutoSync(userId: string, store: AppStore): () => void {
  activeUserId = userId;
  paused = false;

  const unsubscribeStore = store.subscribe(() => {
    scheduleCloudSync();
  });

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      void flushCloudSync();
    }
  };

  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    pauseCloudAutoSync();
    activeUserId = null;
    unsubscribeStore();
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

/** 데이터 관리 모달 등에서 수동 재시도 */
export async function flushCloudSyncNow(userId: string): Promise<void> {
  activeUserId = userId;
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  await flushCloudSync();
}

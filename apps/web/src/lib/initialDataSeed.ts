/** IndexedDB 기본 샘플 JSON을 이미 한 번 불러왔거나, 사용자가 초기화한 경우 시드 재적재를 막는다. */
export const INITIAL_SEED_LOADED_KEY = 'rc_initial_seed_loaded';

export function hasInitialSeedBeenLoaded(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.localStorage.getItem(INITIAL_SEED_LOADED_KEY) === '1';
}

export function markInitialSeedLoaded(): void {
  window.localStorage.setItem(INITIAL_SEED_LOADED_KEY, '1');
}

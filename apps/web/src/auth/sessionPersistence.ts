const REMEMBER_LOGIN_KEY = 'rc_auth_remember_login';
const REMEMBER_LOGIN_CHANGE_EVENT = 'rc-auth-remember-login-change';

export function getRememberLoginPreference(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem(REMEMBER_LOGIN_KEY) !== 'false';
}

export function setRememberLoginPreference(remember: boolean): void {
  if (typeof window === 'undefined') return;

  window.localStorage.setItem(REMEMBER_LOGIN_KEY, String(remember));
  window.dispatchEvent(new Event(REMEMBER_LOGIN_CHANGE_EVENT));
}

export function subscribeToRememberLoginPreference(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === REMEMBER_LOGIN_KEY) onChange();
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(REMEMBER_LOGIN_CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(REMEMBER_LOGIN_CHANGE_EVENT, onChange);
  };
}

export const authSessionStorage = {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null;

    const storage = getRememberLoginPreference() ? window.localStorage : window.sessionStorage;
    return storage.getItem(key);
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;

    const rememberLogin = getRememberLoginPreference();
    const activeStorage = rememberLogin ? window.localStorage : window.sessionStorage;
    const inactiveStorage = rememberLogin ? window.sessionStorage : window.localStorage;

    activeStorage.setItem(key, value);
    inactiveStorage.removeItem(key);
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return;

    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};

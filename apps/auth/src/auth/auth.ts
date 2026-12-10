import type {
  AuthChangeEvent,
  Session,
  SignInWithPasswordCredentials,
  SignUpWithPasswordCredentials,
  User,
} from '@supabase/supabase-js';

import { getSupabaseClient } from '@/lib/supabase';

export type AuthChangeHandler = (event: AuthChangeEvent, session: Session | null) => void;

/** 이메일·비밀번호 회원가입 */
export async function signUp(credentials: SignUpWithPasswordCredentials) {
  const supabase = getSupabaseClient();
  return supabase.auth.signUp(credentials);
}

/** 이메일·비밀번호 로그인 */
export async function signIn(credentials: SignInWithPasswordCredentials) {
  const supabase = getSupabaseClient();
  return supabase.auth.signInWithPassword(credentials);
}

/** 로그아웃 */
export async function signOut() {
  const supabase = getSupabaseClient();
  return supabase.auth.signOut();
}

/** 저장된 세션 조회 (새로고침 시 초기 상태 복원용) */
export async function getSession() {
  const supabase = getSupabaseClient();
  return supabase.auth.getSession();
}

/** 로그인 상태 변경 구독 — 반환값의 unsubscribe로 해제 */
export function onAuthChange(handler: AuthChangeHandler) {
  const supabase = getSupabaseClient();
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(handler);
  return subscription;
}

export function getUserEmail(user: User | null): string | null {
  return user?.email ?? null;
}

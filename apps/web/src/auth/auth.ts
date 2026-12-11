import type {
  AuthChangeEvent,
  Session,
  SignInWithPasswordCredentials,
  SignUpWithPasswordCredentials,
  User,
} from '@supabase/supabase-js';

import { getSupabaseClient } from '@/lib/supabase/client';

export type AuthChangeHandler = (event: AuthChangeEvent, session: Session | null) => void;

export async function signUp(credentials: SignUpWithPasswordCredentials) {
  return getSupabaseClient().auth.signUp(credentials);
}

export async function signIn(credentials: SignInWithPasswordCredentials) {
  return getSupabaseClient().auth.signInWithPassword(credentials);
}

export async function requestPasswordReset(email: string, redirectTo: string) {
  return getSupabaseClient().auth.resetPasswordForEmail(email, { redirectTo });
}

export async function signOut() {
  return getSupabaseClient().auth.signOut();
}

export async function getSession() {
  return getSupabaseClient().auth.getSession();
}

export function onAuthChange(handler: AuthChangeHandler) {
  const {
    data: { subscription },
  } = getSupabaseClient().auth.onAuthStateChange(handler);
  return subscription;
}

export function getUserEmail(user: User | null): string | null {
  return user?.email ?? null;
}

/** 로그인 세션에서 비밀번호 변경 */
export async function updatePassword(newPassword: string) {
  return getSupabaseClient().auth.updateUser({ password: newPassword });
}

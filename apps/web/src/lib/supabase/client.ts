import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { authSessionStorage } from '@/auth/sessionPersistence';
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabase/config';

let client: SupabaseClient | null = null;

/** 브라우저용 Supabase 싱글톤 (anon 키만) */
export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    const url = getSupabaseUrl();
    const anonKey = getSupabaseAnonKey();
    if (!url || !anonKey) {
      throw new Error(
        'Supabase 환경 변수가 없습니다. apps/web/.env.local에 NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY를 설정하세요.'
      );
    }
    client = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: authSessionStorage,
      },
    });
  }
  return client;
}

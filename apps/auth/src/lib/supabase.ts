import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function assertEnv(value: string | undefined, name: string): string {
  if (!value || value.trim() === '') {
    throw new Error(`${name} 환경 변수가 설정되지 않았습니다. apps/auth/.env.local을 확인하세요.`);
  }
  return value;
}

let client: SupabaseClient | null = null;

/** 브라우저에서 사용하는 Supabase 클라이언트 싱글톤 (anon 키만 사용) */
export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    client = createClient(
      assertEnv(supabaseUrl, 'VITE_SUPABASE_URL'),
      assertEnv(supabaseAnonKey, 'VITE_SUPABASE_ANON_KEY'),
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      }
    );
  }
  return client;
}

import type { PostgrestError } from '@supabase/supabase-js';

/** PostgREST/Supabase 오류를 사용자용 한국어로 변환 (키·토큰 노출 없음) */
export function toCloudSyncMessage(error: PostgrestError, action: 'pull' | 'push'): string {
  const code = error.code ?? '';
  const details = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();

  if (
    code === 'PGRST205' ||
    code === '42P01' ||
    details.includes('user_app_snapshots') ||
    details.includes('does not exist')
  ) {
    return 'Supabase에 user_app_snapshots 테이블이 없습니다. 대시보드 SQL Editor에서 docs/supabase-setup.md 의 SQL을 실행해 주세요.';
  }

  if (code === '42501' || details.includes('row-level security')) {
    return '클라우드 DB 권한(RLS)이 거부되었습니다. supabase-setup.md 의 RLS 정책을 다시 적용해 주세요.';
  }

  if (code === 'PGRST301' || details.includes('jwt')) {
    return 'Supabase API 키 또는 로그인 세션이 올바르지 않습니다. Settings → API의 anon(legacy JWT) 키를 쓰는지 확인해 주세요.';
  }

  if (action === 'pull') {
    return `클라우드 데이터를 불러오지 못했습니다. (${code || '오류'}) 네트워크·테이블 설정을 확인해 주세요.`;
  }

  return `클라우드에 저장하지 못했습니다. (${code || '오류'}) 네트워크·테이블 설정을 확인해 주세요.`;
}

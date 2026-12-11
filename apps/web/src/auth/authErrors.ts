import type { AuthError } from '@supabase/supabase-js';

/** Supabase Auth 오류 → 한국어 메시지 */
export function toKoreanAuthMessage(error: AuthError | Error | null): string {
  if (!error) {
    return '알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
  }

  const code = 'code' in error && typeof error.code === 'string' ? error.code : '';
  const message = error.message.toLowerCase();

  switch (code) {
    case 'invalid_credentials':
      return '이메일 또는 비밀번호가 올바르지 않습니다.';
    case 'user_already_exists':
    case 'email_exists':
      return '이미 가입된 이메일입니다.';
    case 'email_not_confirmed':
      return '이메일 인증이 완료되지 않았습니다.';
    case 'weak_password':
      return '비밀번호는 비밀번호는 영문 대문자, 영문 소문자, 숫자, 특수문자를 각각 1개 이상 포함해야 합니다.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    case 'otp_expired':
      return '비밀번호 재설정 링크가 만료되었거나 이미 사용되었습니다. 새 링크를 요청해 주세요.';
    default:
      break;
  }

  if (message.includes('email rate limit exceeded')) {
    return '재설정 메일 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  }
  if (message.includes('email link is invalid or has expired')) {
    return '비밀번호 재설정 링크가 만료되었거나 이미 사용되었습니다. 새 링크를 요청해 주세요.';
  }
  if (message.includes('invalid login credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (message.includes('email not confirmed')) {
    return '이메일 인증이 완료되지 않았습니다.';
  }

  return '요청을 처리하지 못했습니다. 입력 내용을 확인한 뒤 다시 시도해 주세요.';
}

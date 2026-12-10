import type { AuthError } from '@supabase/supabase-js';

/** Supabase Auth 오류를 사용자에게 보여줄 한국어 메시지로 변환 */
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
      return '이미 가입된 이메일입니다. 로그인하거나 비밀번호를 재설정해 주세요.';
    case 'email_not_confirmed':
      return '이메일 인증이 완료되지 않았습니다. 받은 편지함의 인증 링크를 확인해 주세요.';
    case 'weak_password':
      return '비밀번호가 너무 약합니다. 6자 이상의 더 안전한 비밀번호를 사용해 주세요.';
    case 'signup_disabled':
      return '현재 회원가입이 제한되어 있습니다.';
    case 'over_request_rate_limit':
      return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    case 'validation_failed':
      return '입력 형식이 올바르지 않습니다. 이메일과 비밀번호를 확인해 주세요.';
    default:
      break;
  }

  if (message.includes('invalid login credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (message.includes('user already registered')) {
    return '이미 가입된 이메일입니다.';
  }
  if (message.includes('email not confirmed')) {
    return '이메일 인증이 완료되지 않았습니다.';
  }
  if (message.includes('password')) {
    return '비밀번호 요구 사항을 확인해 주세요.';
  }

  return '요청을 처리하지 못했습니다. 입력 내용을 확인한 뒤 다시 시도해 주세요.';
}

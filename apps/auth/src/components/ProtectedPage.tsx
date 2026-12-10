import { useState } from 'react';

import { signOut } from '@/auth/auth';
import { toKoreanAuthMessage } from '@/auth/authErrors';

const defaultMainAppUrl = 'http://localhost:3000';

type ProtectedPageProps = {
  email: string;
};

function resolveMainAppUrl(): string {
  const configured = import.meta.env.VITE_MAIN_APP_URL?.trim();
  return configured && configured.length > 0 ? configured : defaultMainAppUrl;
}

/** 로그인 후에만 보이는 보호 화면 */
export function ProtectedPage({ email }: ProtectedPageProps) {
  const mainAppUrl = resolveMainAppUrl();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleLogout() {
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);
    const { error } = await signOut();
    if (error) {
      setErrorMessage(toKoreanAuthMessage(error));
    }
    setSubmitting(false);
  }

  return (
    <section className="protected" aria-labelledby="protected-heading">
      <h1 className="protected__title" id="protected-heading">
        로그인됨
      </h1>
      <p className="protected__email">
        <span className="visually-hidden">사용자 이메일: </span>
        {email}
      </p>

      <p className="protected__hint">
        이 화면은 Supabase 로그인이 동작하는지 확인하는 인증 데모의 마지막 단계입니다. 루틴 앱
        본체는 아래 버튼으로 이동하세요. (아직 계정 연동은 되어 있지 않습니다.)
      </p>

      <a className="protected__continue" href={mainAppUrl}>
        Routine Challenger 열기
      </a>

      <p
        className={`auth-form__message ${errorMessage ? 'auth-form__message--visible' : ''}`}
        role="alert"
        aria-live="polite"
      >
        {errorMessage ?? '\u00a0'}
      </p>

      <button
        className="protected__logout"
        type="button"
        disabled={submitting}
        aria-busy={submitting}
        onClick={handleLogout}
      >
        {submitting ? '로그아웃 중…' : '로그아웃'}
      </button>
    </section>
  );
}

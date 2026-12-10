import type { Session } from '@supabase/supabase-js';
import { FormEvent, useId, useState } from 'react';

import { signIn, signUp } from '@/auth/auth';
import { toKoreanAuthMessage } from '@/auth/authErrors';

export type AuthMode = 'signIn' | 'signUp';

type AuthFormProps = {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  /** signIn/signUp 응답 세션을 상위 UI에 즉시 반영 (onAuthStateChange 보조) */
  onSessionChange: (session: Session | null) => void;
};

/** 로그인·회원가입 폼 (이메일/비밀번호, 전환, 로딩·에러 표시) */
export function AuthForm({ mode, onModeChange, onSessionChange }: AuthFormProps) {
  const formId = useId();
  const emailId = `${formId}-email`;
  const passwordId = `${formId}-password`;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isSignUp = mode === 'signUp';
  const title = isSignUp ? '회원가입' : '로그인';
  const desc = isSignUp
    ? '이메일과 비밀번호로 계정을 만드세요.'
    : '이메일과 비밀번호로 로그인하세요.';
  const submitLabel = isSignUp ? '가입하기' : '로그인';

  function switchMode(next: AuthMode) {
    setErrorMessage(null);
    setSuccessMessage(null);
    onModeChange(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        setErrorMessage('이메일과 비밀번호를 모두 입력해 주세요.');
        return;
      }

      if (isSignUp) {
        const { data, error } = await signUp({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMessage(toKoreanAuthMessage(error));
          return;
        }
        if (data.session) {
          onSessionChange(data.session);
          return;
        }
        setSuccessMessage(
          '회원가입이 완료되었습니다. 이메일로 받은 인증 링크를 확인한 뒤 로그인해 주세요.'
        );
        switchMode('signIn');
        return;
      }

      const { data, error } = await signIn({
        email: trimmedEmail,
        password,
      });
      if (error) {
        setErrorMessage(toKoreanAuthMessage(error));
        return;
      }
      if (data.session) {
        onSessionChange(data.session);
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : '알 수 없는 오류가 발생했습니다.';
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  }

  const feedback = errorMessage ?? successMessage;
  const feedbackIsError = Boolean(errorMessage);

  return (
    <section className="auth-card" aria-labelledby={`${formId}-heading`}>
      <h1 className="auth-card__title" id={`${formId}-heading`}>
        {title}
      </h1>
      <p className="auth-card__desc">{desc}</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form__field">
          <label className="auth-form__label" htmlFor={emailId}>
            이메일
          </label>
          <input
            className="auth-form__input"
            id={emailId}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            disabled={submitting}
            onChange={event => setEmail(event.target.value)}
          />
        </div>

        <div className="auth-form__field">
          <label className="auth-form__label" htmlFor={passwordId}>
            비밀번호
          </label>
          <input
            className="auth-form__input"
            id={passwordId}
            name="password"
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            required
            minLength={6}
            value={password}
            disabled={submitting}
            onChange={event => setPassword(event.target.value)}
          />
        </div>

        <p
          className={`auth-form__message ${
            feedback
              ? `auth-form__message--visible${feedbackIsError ? '' : ' auth-form__message--success'}`
              : ''
          }`}
          role={feedbackIsError ? 'alert' : 'status'}
          aria-live="polite"
        >
          {feedback ?? '\u00a0'}
        </p>

        <button
          className="auth-form__submit"
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
        >
          {submitting ? (
            <>
              <span className="auth-form__submit-spinner" aria-hidden="true" />
              처리 중…
            </>
          ) : (
            submitLabel
          )}
        </button>

        <p className="auth-form__switch">
          {isSignUp ? '이미 계정이 있으신가요?' : '아직 계정이 없으신가요?'}{' '}
          <button
            className="auth-form__switch-btn"
            type="button"
            disabled={submitting}
            onClick={() => switchMode(isSignUp ? 'signIn' : 'signUp')}
          >
            {isSignUp ? '로그인' : '회원가입'}
          </button>
        </p>
      </form>
    </section>
  );
}

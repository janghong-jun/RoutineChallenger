'use client';

import type { Session } from '@supabase/supabase-js';
import { FormEvent, useId, useState, useSyncExternalStore } from 'react';

import { signIn, signUp } from '@/auth/auth';
import { toKoreanAuthMessage } from '@/auth/authErrors';
import {
  getRememberLoginPreference,
  setRememberLoginPreference,
  subscribeToRememberLoginPreference,
} from '@/auth/sessionPersistence';
import { PasswordHelpModal } from './PasswordHelpModal';
import styles from './Auth.module.scss';

export type AuthMode = 'signIn' | 'signUp';

type AuthFormProps = {
  onSessionChange: (session: Session) => void;
  recoveryNotice?: string | null;
};

/** Routine Challenger 통합 로그인·회원가입 폼 */
export function AuthForm({ onSessionChange, recoveryNotice }: AuthFormProps) {
  const formId = useId();
  const emailId = `${formId}-email`;
  const passwordId = `${formId}-password`;
  const rememberLoginId = `${formId}-remember-login`;
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(recoveryNotice ?? null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPasswordHelpOpen, setIsPasswordHelpOpen] = useState(false);
  const [recoveryNoticeDismissed, setRecoveryNoticeDismissed] = useState(false);
  const rememberLogin = useSyncExternalStore(
    subscribeToRememberLoginPreference,
    getRememberLoginPreference,
    () => true
  );

  const isSignUp = mode === 'signUp';

  function switchMode(next: AuthMode) {
    setErrorMessage(null);
    setSuccessMessage(null);
    setMode(next);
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
        setSuccessMessage('가입이 완료되었습니다. 이메일 인증 후 로그인해 주세요.');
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
      setErrorMessage(caught instanceof Error ? caught.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  const feedback =
    errorMessage ?? successMessage ?? (recoveryNoticeDismissed ? null : recoveryNotice);
  const feedbackIsError = Boolean(errorMessage ?? (!recoveryNoticeDismissed && recoveryNotice));

  return (
    <>
      <main className={styles.shell}>
        <section className={styles.card} aria-labelledby={`${formId}-heading`}>
          <h1 className={styles.title} id={`${formId}-heading`}>
            Routine Challenger
          </h1>
          <p className={styles.desc}>
            {isSignUp
              ? '계정을 생성하면 루틴 데이터를 클라우드에 안전하게 저장하고 관리할 수 있습니다.'
              : '로그인하면 루틴과 경험치 데이터가 클라우드에 자동으로 동기화됩니다.'}
          </p>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.field}>
              <label className={styles.label} htmlFor={emailId}>
                이메일
              </label>
              <input
                className={styles.input}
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

            <div className={styles.field}>
              <label className={styles.label} htmlFor={passwordId}>
                비밀번호
              </label>
              <input
                className={styles.input}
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

            {!isSignUp && (
              <label className={styles.rememberLogin} htmlFor={rememberLoginId}>
                <input
                  className={styles.rememberLoginCheckbox}
                  id={rememberLoginId}
                  type="checkbox"
                  checked={rememberLogin}
                  disabled={submitting}
                  onChange={event => setRememberLoginPreference(event.target.checked)}
                />
                <span>자동 로그인</span>
              </label>
            )}

            <p
              className={`${styles.message} ${feedback ? styles.messageVisible : ''} ${
                feedback && !feedbackIsError ? styles.messageSuccess : ''
              }`}
              role={feedbackIsError ? 'alert' : 'status'}
              aria-live="polite"
            >
              {feedback ?? '\u00a0'}
            </p>

            <button
              className={styles.submit}
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? '처리 중…' : isSignUp ? '가입하기' : '로그인'}
            </button>

            <p className={styles.switch}>
              {isSignUp ? '이미 계정이 있으신가요?' : '처음이신가요?'}{' '}
              <button
                className={styles.switchBtn}
                type="button"
                disabled={submitting}
                onClick={() => switchMode(isSignUp ? 'signIn' : 'signUp')}
              >
                {isSignUp ? '로그인' : '회원가입'}
              </button>
            </p>
            {!isSignUp && (
              <p className={styles.forgotPassword}>
                비밀번호를 잊으셨나요?{' '}
                <button
                  type="button"
                  className={styles.forgotPasswordButton}
                  onClick={() => {
                    setErrorMessage(null);
                    setRecoveryNoticeDismissed(true);
                    setIsPasswordHelpOpen(true);
                  }}
                >
                  비밀번호 찾기
                </button>
              </p>
            )}
          </form>
        </section>
      </main>
      {isPasswordHelpOpen && (
        <PasswordHelpModal initialEmail={email} onClose={() => setIsPasswordHelpOpen(false)} />
      )}
    </>
  );
}

'use client';

import { FormEvent, useId, useState } from 'react';

import { updatePassword } from '@/auth/auth';
import { toKoreanAuthMessage } from '@/auth/authErrors';
import styles from './Auth.module.scss';

type PasswordRecoveryFormProps = {
  onContinue: () => void;
};

export function PasswordRecoveryForm({ onContinue }: PasswordRecoveryFormProps) {
  const formId = useId();
  const passwordId = `${formId}-new-password`;
  const confirmId = `${formId}-confirm-password`;
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setErrorMessage(null);
    if (password.length < 6) {
      setErrorMessage('비밀번호는 6자 이상이어야 합니다.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('새 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await updatePassword(password);
      if (error) {
        setErrorMessage(toKoreanAuthMessage(error));
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setIsComplete(true);
    } catch (caught) {
      setErrorMessage(caught instanceof Error ? caught.message : '비밀번호 변경에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  const message = errorMessage ?? (isComplete ? '비밀번호를 재설정했습니다.' : null);

  return (
    <main className={styles.shell}>
      <section className={styles.card} aria-labelledby={`${formId}-heading`}>
        <h1 className={styles.title} id={`${formId}-heading`}>
          비밀번호 재설정
        </h1>
        <p className={styles.desc}>
          {isComplete
            ? '새 비밀번호가 저장되었습니다. 계속해서 앱을 이용할 수 있습니다.'
            : '새 비밀번호를 입력하고 한 번 더 확인해 주세요.'}
        </p>

        {isComplete ? (
          <>
            <p
              className={`${styles.message} ${styles.messageVisible} ${styles.messageSuccess}`}
              role="status"
              aria-live="polite"
            >
              {message}
            </p>
            <button type="button" className={styles.submit} onClick={onContinue}>
              앱으로 이동
            </button>
          </>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit} aria-busy={submitting} noValidate>
            <div className={styles.field}>
              <label className={styles.label} htmlFor={passwordId}>
                새 비밀번호
              </label>
              <input
                className={styles.input}
                id={passwordId}
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={password}
                disabled={submitting}
                onChange={event => setPassword(event.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor={confirmId}>
                새 비밀번호 확인
              </label>
              <input
                className={styles.input}
                id={confirmId}
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={confirmPassword}
                disabled={submitting}
                onChange={event => setConfirmPassword(event.target.value)}
              />
            </div>
            <p
              className={`${styles.message} ${message ? styles.messageVisible : ''}`}
              role="alert"
              aria-live="polite"
            >
              {errorMessage ?? '\u00a0'}
            </p>
            <button
              className={styles.submit}
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? '변경 중…' : '새 비밀번호 저장'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

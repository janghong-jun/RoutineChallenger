'use client';

import { FormEvent, useId, useRef, useState } from 'react';

import { requestPasswordReset } from '@/auth/auth';
import { toKoreanAuthMessage } from '@/auth/authErrors';
import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import { Icon } from '@routine-challenger/ui';
import formStyles from './Auth.module.scss';
import styles from './PasswordHelpModal.module.scss';

type PasswordHelpModalProps = {
  initialEmail?: string;
  onClose: () => void;
};

export function PasswordHelpModal({ initialEmail = '', onClose }: PasswordHelpModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const emailId = useId();
  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useModalAccessibility(true, dialogRef, onClose);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('가입한 이메일 주소를 입력해 주세요.');
      setSuccessMessage(null);
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const redirectTo = new URL(window.location.pathname, window.location.origin).toString();
      const { error } = await requestPasswordReset(trimmedEmail, redirectTo);
      if (error) {
        setErrorMessage(toKoreanAuthMessage(error));
        return;
      }
      setSuccessMessage(
        '계정이 등록되어 있다면 비밀번호 재설정 링크가 전송됩니다. 이메일을 확인해 주세요.'
      );
    } catch (caught) {
      setErrorMessage(
        caught instanceof Error ? caught.message : '재설정 메일을 보내지 못했습니다.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const feedback = errorMessage ?? successMessage;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <section
        ref={dialogRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={submitting}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
      >
        <header className={styles.header}>
          <h2 className={styles.title} id={titleId}>
            비밀번호 찾기
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="비밀번호 찾기 안내 닫기"
          >
            <Icon name="x" size={20} />
          </button>
        </header>
        <div className={styles.body}>
          <p className={styles.description}>
            가입한 이메일 주소를 입력하면 비밀번호 재설정 링크를 보내드립니다.
          </p>
          <form className={formStyles.form} onSubmit={handleSubmit} noValidate>
            <div className={formStyles.field}>
              <label className={formStyles.label} htmlFor={emailId}>
                이메일
              </label>
              <input
                className={formStyles.input}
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
            <p
              className={`${formStyles.message} ${feedback ? formStyles.messageVisible : ''} ${
                successMessage ? formStyles.messageSuccess : ''
              }`}
              role={errorMessage ? 'alert' : 'status'}
              aria-live="polite"
            >
              {feedback ?? '\u00a0'}
            </p>
            <button
              className={formStyles.submit}
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? '전송 중…' : '재설정 메일 보내기'}
            </button>
          </form>
          <p className={styles.support}>
            메일을 받지 못하거나 문제가 계속되면{' '}
            <a href="mailto:kbhj0729@gmail.com">kbhj0729@gmail.com</a>으로 문의해 주세요.
          </p>
        </div>
      </section>
    </div>
  );
}

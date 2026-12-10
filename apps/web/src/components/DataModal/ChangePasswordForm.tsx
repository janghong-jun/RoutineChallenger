'use client';

import { FormEvent, useId, useState } from 'react';

import { updatePassword } from '@/auth/auth';
import { toKoreanAuthMessage } from '@/auth/authErrors';
import styles from './DataModal.module.scss';

type ChangePasswordFormProps = {
  disabled: boolean;
  onStatus: (message: string) => void;
  onBusyChange: (busy: boolean) => void;
};

/** 계정 비밀번호 변경 (로그인 세션 필요) */
export function ChangePasswordForm({ disabled, onStatus, onBusyChange }: ChangePasswordFormProps) {
  const formId = useId();
  const newId = `${formId}-new-password`;
  const confirmId = `${formId}-confirm-password`;
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) {
      return;
    }

    if (nextPassword.length < 6) {
      onStatus('비밀번호는 6자 이상이어야 합니다.');
      return;
    }
    if (nextPassword !== confirmPassword) {
      onStatus('새 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    onBusyChange(true);
    onStatus('');
    try {
      const { error } = await updatePassword(nextPassword);
      if (error) {
        onStatus(toKoreanAuthMessage(error));
        return;
      }
      setNextPassword('');
      setConfirmPassword('');
      onStatus('비밀번호를 변경했습니다.');
    } catch (caught) {
      onStatus(caught instanceof Error ? caught.message : '비밀번호 변경에 실패했습니다.');
    } finally {
      onBusyChange(false);
    }
  }

  return (
    <form
      className={styles.passwordForm}
      onSubmit={handleSubmit}
      aria-labelledby={`${formId}-password-heading`}
    >
      <h4 className={styles.passwordTitle} id={`${formId}-password-heading`}>
        비밀번호 변경
      </h4>
      <label className={styles.passwordLabel} htmlFor={newId}>
        새 비밀번호
      </label>
      <input
        className={styles.passwordInput}
        id={newId}
        type="password"
        autoComplete="new-password"
        minLength={6}
        value={nextPassword}
        disabled={disabled}
        onChange={event => setNextPassword(event.target.value)}
      />
      <label className={styles.passwordLabel} htmlFor={confirmId}>
        새 비밀번호 확인
      </label>
      <input
        className={styles.passwordInput}
        id={confirmId}
        type="password"
        autoComplete="new-password"
        minLength={6}
        value={confirmPassword}
        disabled={disabled}
        onChange={event => setConfirmPassword(event.target.value)}
      />
      <button
        className={`${styles.dataAction} ${styles.dataActionImport}`}
        type="submit"
        disabled={disabled}
      >
        비밀번호 변경
      </button>
    </form>
  );
}

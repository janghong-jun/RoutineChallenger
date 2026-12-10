'use client';

import { FormEvent, useId, useState } from 'react';

import { signIn, updatePassword } from '@/auth/auth';
import { toKoreanAuthMessage } from '@/auth/authErrors';
import styles from './DataModal.module.scss';

type ChangePasswordFormProps = {
  disabled: boolean;
  email: string;
  userId: string;
  onStatus: (message: string) => void;
  onBusyChange: (busy: boolean) => void;
};

/** 계정 비밀번호 변경 (로그인 세션 필요) */
export function ChangePasswordForm({
  disabled,
  email,
  userId,
  onStatus,
  onBusyChange,
}: ChangePasswordFormProps) {
  const formId = useId();
  const currentId = `${formId}-current-password`;
  const newId = `${formId}-new-password`;
  const confirmId = `${formId}-confirm-password`;
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) {
      return;
    }

    if (!currentPassword) {
      onStatus('현재 비밀번호를 입력해 주세요.');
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
      const { data: verification, error: verificationError } = await signIn({
        email,
        password: currentPassword,
      });
      if (verificationError) {
        onStatus(toKoreanAuthMessage(verificationError));
        return;
      }
      if (verification.user?.id !== userId) {
        onStatus('현재 로그인 계정을 확인하지 못했습니다. 다시 로그인한 뒤 시도해 주세요.');
        return;
      }

      const { error } = await updatePassword(nextPassword);
      if (error) {
        onStatus(toKoreanAuthMessage(error));
        return;
      }
      setCurrentPassword('');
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
      <label className={styles.passwordLabel} htmlFor={currentId}>
        현재 비밀번호
      </label>
      <input
        className={styles.passwordInput}
        id={currentId}
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        disabled={disabled}
        onChange={event => setCurrentPassword(event.target.value)}
      />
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

'use client';

import { useId, useRef, useState } from 'react';

import { Icon } from '@routine-challenger/ui';
import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import { ChangePasswordForm } from './ChangePasswordForm';
import styles from './DataModal.module.scss';

type ChangePasswordModalProps = {
  email: string;
  userId: string;
  onClose: () => void;
};

export function ChangePasswordModal({ email, userId, onClose }: ChangePasswordModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useModalAccessibility(true, dialogRef, onClose);

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        ref={dialogRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={busy}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 className={styles.title} id={titleId}>
            비밀번호 변경
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="비밀번호 변경 창 닫기"
            onClick={onClose}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className={styles.body}>
          <ChangePasswordForm
            disabled={busy}
            email={email}
            userId={userId}
            onStatus={setStatus}
            onBusyChange={setBusy}
            onSuccess={onClose}
          />
          {status && (
            <p className={styles.status} role="status" aria-live="polite" aria-atomic="true">
              {status}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

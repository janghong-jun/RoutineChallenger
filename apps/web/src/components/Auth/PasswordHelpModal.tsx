'use client';

import { useId, useRef } from 'react';

import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import { Icon } from '@routine-challenger/ui';
import styles from './PasswordHelpModal.module.scss';

type PasswordHelpModalProps = {
  onClose: () => void;
};

export function PasswordHelpModal({ onClose }: PasswordHelpModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useModalAccessibility(true, dialogRef, onClose);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <section
        ref={dialogRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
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
          <p className={styles.description}>비밀번호를 잊으셨다면 아래 이메일로 문의해 주세요.</p>
          <a className={styles.emailLink} href="mailto:kbhj0729@gmail.com">
            kbhj0729@gmail.com
          </a>
        </div>
      </section>
    </div>
  );
}

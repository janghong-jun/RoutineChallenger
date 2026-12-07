import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@routine-challenger/ui';
import styles from './not-found.module.scss';

export const metadata: Metadata = {
  title: '페이지를 찾을 수 없음 — Routine Challenger',
  description:
    '요청한 주소에 해당하는 페이지가 없습니다. Routine Challenger 메인 화면으로 이동하세요.',
};

export default function NotFound() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brandLink} aria-label="Routine Challenger 메인으로">
            <svg className={styles.brandMark} viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" className={styles.brandRing} />
              <path d="M12 3a9 9 0 0 1 9 9" className={styles.brandArc} />
              <path d="M8.5 12.5l2.4 2.4 4.6-5" className={styles.brandCheck} />
            </svg>
            <span className={styles.brandName}>Routine Challenger</span>
          </Link>
        </div>
      </header>

      <main className={styles.main} id="main-content" tabIndex={-1}>
        <section className={styles.card} aria-labelledby="not-found-title">
          <span className={styles.iconWrap} aria-hidden="true">
            <Icon name="target" size={28} />
          </span>
          <p className={styles.code} aria-hidden="true">
            404
          </p>
          <h1 id="not-found-title" className={styles.title}>
            페이지를 찾을 수 없어요
          </h1>
          <p className={styles.description}>
            주소가 잘못되었거나 삭제·이동된 경로일 수 있어요. 오늘의 루틴은 메인 화면에서 이어서
            확인할 수 있어요.
          </p>
          <div className={styles.actions}>
            <Link href="/" className={styles.primaryButton}>
              <Icon name="chevron-left" size={18} />
              메인으로 돌아가기
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

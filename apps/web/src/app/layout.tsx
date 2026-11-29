import type { Metadata } from 'next';
import Script from 'next/script';
import 'react-datepicker/dist/react-datepicker.css';
import './globals.css';
import { ReactFrameworkMarkerCleanup } from '@/components/ReactFrameworkMarkerCleanup';
import { FRAMEWORK_MARKER_CLEANUP_SCRIPT } from '@/lib/reactFrameworkMarkers';
import { StoreProvider } from '@/providers/StoreProvider';

export const metadata: Metadata = {
  title: 'Routine Challenger — 성장형 개인 루틴 관리 서비스',
  description: '매일의 실천을 경험치(EXP)와 타이틀로 축적하는 성장형 습관 챌린저',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover' as const,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="light" suppressHydrationWarning>
      <body>
        <Script id="rc-framework-marker-cleanup" strategy="beforeInteractive">
          {FRAMEWORK_MARKER_CLEANUP_SCRIPT}
        </Script>
        <ReactFrameworkMarkerCleanup />
        <a href="#main-content" className="skip-link">
          본문 바로가기
        </a>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}

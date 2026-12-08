import type { Metadata } from 'next';
import { GoogleAnalytics } from '@next/third-parties/google';
import 'react-datepicker/dist/react-datepicker.css';
import './globals.css';
import { NativePlatformMarker } from '@/components/NativePlatformMarker';
import { ReactFrameworkMarkerCleanup } from '@/components/ReactFrameworkMarkerCleanup';
import { StoreProvider } from '@/providers/StoreProvider';
import { getKoreaTodayDateString } from '@routine-challenger/core';
import { getGaMeasurementId } from '@/lib/analytics';
import { ROUTINE_CHALLENGER_CSP } from '@/lib/contentSecurityPolicy';

export const metadata: Metadata = {
  title: 'Routine Challenger — 성장형 개인 루틴 관리 서비스',
  description: '매일의 실천을 경험치(EXP)와 타이틀로 축적하는 성장형 습관 챌린저',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover' as const,
};

const isProduction = process.env.NODE_ENV === 'production';
const gaMeasurementId = isProduction ? getGaMeasurementId() : null;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const initialToday = getKoreaTodayDateString();

  return (
    <html lang="ko" data-theme="light" suppressHydrationWarning>
      <head>
        {isProduction && (
          <meta httpEquiv="Content-Security-Policy" content={ROUTINE_CHALLENGER_CSP} />
        )}
      </head>
      <body>
        <NativePlatformMarker />
        <ReactFrameworkMarkerCleanup />
        <a href="#main-content" className="skip-link">
          본문 바로가기
        </a>
        <StoreProvider initialToday={initialToday}>{children}</StoreProvider>
      </body>
      {gaMeasurementId ? <GoogleAnalytics gaId={gaMeasurementId} /> : null}
    </html>
  );
}

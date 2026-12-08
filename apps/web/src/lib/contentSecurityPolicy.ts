import { isGaAnalyticsConfigured } from './analytics';

/**
 * GitHub Pages·Capacitor WebView 공통 기본 CSP (정적 자산만 허용).
 * `next dev`에서는 React/Turbopack이 `eval`·HMR에 의존하므로 layout에서 production일 때만 메타로 적용한다.
 */
function buildRoutineChallengerCsp(includeGoogleAnalytics: boolean): string {
  const scriptSrc = ["'self'", "'unsafe-inline'"];
  const imgSrc = ["'self'", 'data:', 'blob:'];
  const connectSrc = ["'self'"];

  if (includeGoogleAnalytics) {
    scriptSrc.push('https://www.googletagmanager.com');
    imgSrc.push('https://www.google-analytics.com', 'https://www.googletagmanager.com');
    connectSrc.push(
      'https://www.google-analytics.com',
      'https://analytics.google.com',
      'https://region1.google-analytics.com',
      'https://stats.g.doubleclick.net'
    );
  }

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    `script-src ${scriptSrc.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc.join(' ')}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc.join(' ')}`,
    "worker-src 'self' blob:",
  ].join('; ');
}

export const ROUTINE_CHALLENGER_CSP = buildRoutineChallengerCsp(isGaAnalyticsConfigured());

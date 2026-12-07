/**
 * GitHub Pages·Capacitor WebView 공통 기본 CSP (정적 자산만 허용).
 * `next dev`에서는 React/Turbopack이 `eval`·HMR에 의존하므로 layout에서 production일 때만 메타로 적용한다.
 */
export const ROUTINE_CHALLENGER_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
].join('; ');

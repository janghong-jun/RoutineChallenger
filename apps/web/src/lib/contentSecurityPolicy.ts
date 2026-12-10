import { isGoogleTagManagerConfigured } from './analytics';

function getSupabaseConnectOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) {
    return null;
  }
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

/**
 * GitHub Pages·Capacitor WebView 공통 기본 CSP (정적 자산만 허용).
 * `next dev`에서는 React/Turbopack이 `eval`·HMR에 의존하므로 layout에서 production일 때만 메타로 적용한다.
 */
function buildRoutineChallengerCsp(includeGoogleTagManager: boolean): string {
  const scriptSrc = ["'self'", "'unsafe-inline'"];
  const imgSrc = ["'self'", 'data:', 'blob:'];
  const connectSrc = ["'self'"];
  const frameSrc: string[] = [];

  const supabaseOrigin = getSupabaseConnectOrigin();
  if (supabaseOrigin) {
    connectSrc.push(supabaseOrigin);
    const wssOrigin = supabaseOrigin.replace(/^https:/, 'wss:');
    connectSrc.push(wssOrigin);
  }

  if (includeGoogleTagManager) {
    scriptSrc.push('https://www.googletagmanager.com');
    imgSrc.push('https://www.google-analytics.com', 'https://www.googletagmanager.com');
    connectSrc.push(
      'https://www.google-analytics.com',
      'https://analytics.google.com',
      'https://region1.google-analytics.com',
      'https://stats.g.doubleclick.net',
      'https://www.googletagmanager.com'
    );
    frameSrc.push('https://www.googletagmanager.com');
  }

  // frame-ancestors 는 HTTP 헤더에서만 적용된다. meta CSP 에 넣으면 브라우저 경고만 난다.
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    `script-src ${scriptSrc.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc.join(' ')}`,
    "font-src 'self' data: https://cdn.jsdelivr.net",
    `connect-src ${connectSrc.join(' ')}`,
    "worker-src 'self' blob:",
  ];

  if (frameSrc.length > 0) {
    directives.push(`frame-src ${frameSrc.join(' ')}`);
  }

  return directives.join('; ');
}

export const ROUTINE_CHALLENGER_CSP = buildRoutineChallengerCsp(isGoogleTagManagerConfigured());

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
function buildRoutineChallengerCsp(): string {
  const scriptSrc = ["'self'", "'unsafe-inline'"];
  const imgSrc = ["'self'", 'data:', 'blob:'];
  const connectSrc = ["'self'"];

  const supabaseOrigin = getSupabaseConnectOrigin();
  if (supabaseOrigin) {
    connectSrc.push(supabaseOrigin);
    const wssOrigin = supabaseOrigin.replace(/^https:/, 'wss:');
    connectSrc.push(wssOrigin);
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

  return directives.join('; ');
}

export const ROUTINE_CHALLENGER_CSP = buildRoutineChallengerCsp();

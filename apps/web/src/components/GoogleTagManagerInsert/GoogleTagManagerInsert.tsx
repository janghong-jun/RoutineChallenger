import Script from 'next/script';

interface GoogleTagManagerInsertProps {
  gtmId: string;
}

/** GTM 컨테이너 ID는 빌드 전 `getGtmContainerId()`로 검증된 값만 전달한다. */
export function buildGoogleTagManagerBootstrap(gtmId: string): string {
  return `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`;
}

/** `<head>` 최상단 부근 — 정적 export HTML에 gtm.js 부트스트랩이 포함되도록 beforeInteractive 사용 */
export function GoogleTagManagerHead({ gtmId }: GoogleTagManagerInsertProps) {
  return (
    <Script id="gtm-bootstrap" strategy="beforeInteractive">
      {buildGoogleTagManagerBootstrap(gtmId)}
    </Script>
  );
}

/** `<body>` 직후 noscript 폴백 */
export function GoogleTagManagerBody({ gtmId }: GoogleTagManagerInsertProps) {
  return (
    <noscript>
      <iframe
        title="Google Tag Manager"
        src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
      />
    </noscript>
  );
}

import Script from 'next/script';

interface GoogleTagManagerInsertProps {
  gtmId: string;
}

/** GTM 컨테이너 ID는 빌드 전 `getGtmContainerId()`로 검증된 값만 전달한다. */
export function buildGoogleTagManagerBootstrap(gtmId: string): string {
  return `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`;
}

/** 하이드레이션 이후 로드 — beforeInteractive 는 head DOM 불일치(React #418)를 유발할 수 있다 */
export function GoogleTagManagerHead({ gtmId }: GoogleTagManagerInsertProps) {
  return (
    <Script id="gtm-bootstrap" strategy="afterInteractive">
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

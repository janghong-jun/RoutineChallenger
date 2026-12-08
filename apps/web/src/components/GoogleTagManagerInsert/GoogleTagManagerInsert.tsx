import Script from 'next/script';

interface GoogleTagManagerInsertProps {
  gtmId: string;
}

/** Google이 안내하는 gtm.js + dataLayer 초기화 스니펫과 동일한 순서로 삽입한다. */
export function GoogleTagManagerInsert({ gtmId }: GoogleTagManagerInsertProps) {
  return (
    <>
      <Script
        id="gtm-js"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`}
      />
      <Script id="gtm-datalayer-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
        `}
      </Script>
      <noscript>
        <iframe
          title="Google Tag Manager"
          src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
          height="0"
          width="0"
          style={{ display: 'none', visibility: 'hidden' }}
        />
      </noscript>
    </>
  );
}

/** 빌드 시 `NEXT_PUBLIC_GTM_ID`가 있으면 production에서 Google Tag Manager만 로드한다. 태그(GA4 등)는 GTM 콘솔에서 관리. */
const rawGtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim() ?? '';

export function getGtmContainerId(): string | null {
  if (!rawGtmId) {
    return null;
  }
  if (!/^GTM-[A-Z0-9]+$/i.test(rawGtmId)) {
    return null;
  }
  return rawGtmId;
}

export function isGoogleTagManagerConfigured(): boolean {
  return getGtmContainerId() !== null;
}

/** 빌드 시 `NEXT_PUBLIC_GTM_ID`가 있으면 production에서 GTM 스니펫을 삽입한다. */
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

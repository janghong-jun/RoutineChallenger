/**
 * `NEXT_PUBLIC_*`는 Next 빌드 시점에 인라인된다 (GitHub Actions secret → production `apps/web/out`).
 * 값이 없거나 형식이 맞지 않으면 layout에서 GTM 컴포넌트를 렌더하지 않는다.
 */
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

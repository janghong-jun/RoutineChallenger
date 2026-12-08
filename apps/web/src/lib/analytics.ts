/** 빌드 시 `NEXT_PUBLIC_GA_MEASUREMENT_ID`가 있으면 production에서 GA4 페이지뷰만 수집한다. */
const rawId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? '';

export function getGaMeasurementId(): string | null {
  if (!rawId) {
    return null;
  }
  if (!/^G-[A-Z0-9]+$/i.test(rawId)) {
    return null;
  }
  return rawId;
}

export function isGaAnalyticsConfigured(): boolean {
  return getGaMeasurementId() !== null;
}

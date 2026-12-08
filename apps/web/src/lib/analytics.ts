/** 빌드 시 `NEXT_PUBLIC_GA_MEASUREMENT_ID`가 있으면 production에서 GA4 페이지뷰만 수집한다. */
const rawGaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? '';

export function getGaMeasurementId(): string | null {
  if (!rawGaId) {
    return null;
  }
  if (!/^G-[A-Z0-9]+$/i.test(rawGaId)) {
    return null;
  }
  return rawGaId;
}

export function isGaAnalyticsConfigured(): boolean {
  return getGaMeasurementId() !== null;
}

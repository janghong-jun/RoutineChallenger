/**
 * 하루 소감 입력 정책 (UI 안내·검증에 공통 사용)
 */
export const DAILY_REFLECTION_POLICY = {
  recommendedMinLength: 200,
  recommendedMaxLength: 500,
  /** 저장 허용 상한(문자 수) */
  hardMaxLength: 1000,
} as const;

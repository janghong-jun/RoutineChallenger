#!/usr/bin/env node
/**
 * (사용 중단) next export HTML에서 스트리밍 마커를 제거하면 React #418 하이드레이션 오류가 난다.
 * TalkBack 등은 `ReactFrameworkMarkerCleanup` + `sanitizeReactFrameworkMarkers`로 처리한다.
 */
console.warn(
  'strip-next-streaming-markers: 사용 중단 — `apps/web` `pnpm build`에서 더 이상 호출하지 않습니다.'
);

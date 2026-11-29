# Routine Challenger — 작업 이력

최종 갱신: **2026-11-30**

상세 기획·스택·Phase 로드맵은 [`AGENTS.md`](./AGENTS.md), 실행 방법은 [`README.md`](./README.md).

## Phase 한눈에 보기

| Phase | 내용 | 상태 |
| ----- | ---- | ---- |
| 1 | 모노레포·타입·스토리지·웹 골격 | 완료 |
| 2 | UI·DateNavigator·접근성 기초 | 완료 |
| 3 | EXP·타이틀·공휴일·테스트 | 완료 |
| 4 | 일 마감·누락 복구·미완료 토스트 | 완료 |
| 5 | 통계·차트·JSON 백업 | 완료 |
| 6 | Vitest·CI·Pages 배포 | 완료 |
| 7 | Capacitor APK (Pages WebView) | 1차 완료 |

## 시간순 요약

### 2026-11-27 ~ 11-28

- EXP·타이틀·휴식일 방향 확정, pnpm/Turborepo·`packages/*`·웹 대시보드 1차
- IndexedDB·Vitest·GitHub Actions·정적 export 초안

### 2026-11-28 전후

- UI 토큰·SVG 아이콘, DateNavigator·모달 a11y
- `apps/web` 단독 workspace 제거 → **루트에서만** `pnpm dev`

### 2026-11-29 (낮)

- Phase 3~6: EXP 정산, 마감·토스트, 통계, Vitest·Pages workflow
- DatePicker·아이콘 피커·템플릿·DataModal(내보내기/가져오기/초기화)
- 버그: JSON 가져오기 후 타이틀 동기화, 연속일 즉시 반영, 미래일 완료 차단 등
- Prettier·CI `format:check`, README 정리

### 2026-11-29 (Capacitor)

- `apps/capacitor`: Pages URL WebView, APK `gradlew assembleDebug|Release`
- 앱 JSON 내보내기(공유 시트), safe-area·시스템 바
- 문서: `docs/capacitor-android.md`

### 2026-11-29 (저녁) — TalkBack

- Next 스트리밍 마커 제거(빌드 스크립트 + 런타임 정리)
- 헤더·루틴·통계·날짜 등 `aria-hidden` / `aria-label` 정리 (`699e855` 등)

### 2026-11-29 ~ 11-30 — 스플래시

- 중앙 AVD: 링 한 바퀴 → 체크, 최소 3초, **아이콘만** 페이드
- 하단 ROUTINE / CHALLENGER, 미리보기 `apps/capacitor/resources/splash-preview.html`
- 실기 비율: 아이콘 **288dp** 슬롯, 워드마크 **200×80dp** 캔버스 (38dp만 쓰면 OS가 확대됨 → 수정 완료)
- 커밋: `7e357c6`, `5d94067`, `4d7f67d`

### 2026-11-30

- Prettier에서 `**/*.md` 제외 (`format` / `format:check`)
- 본 리포트·README 간략화

## 자주 쓰는 경로

| 목적 | 위치 |
| ---- | ---- |
| WebView URL | `apps/capacitor/capacitor.config.ts` (`CAPACITOR_SERVER_URL` → `pnpm mobile:sync`) |
| 런처 앱 이름 | `apps/capacitor/android/.../values/strings.xml` |
| APK 빌드 | `apps/capacitor/android` → `gradlew assembleDebug` |
| 코어·EXP 테스트 | `packages/core/` |
| Capacitor 안내 | `docs/capacitor-android.md` |

## 남은 일·한계 (짧게)

- 웹: OS 푸시 없음, 진입 시 미완료 토스트만
- 앱(URL 모드): 오프라인 불가, UI 변경은 **Pages 배포** 후 앱 재실행
- 향후 **DB·앱 푸시** (Capacitor, `AGENTS.md` 9장)

### 2026-11-30 (정리)

- Playwright E2E(`e2e/`, `test:e2e`) 제거 — CI 미사용, Vitest로 검증 유지

### 2026-11-30 (Expo 제거)

- 미사용 `apps/android`(Expo)·`docs/android-hybrid.md` 삭제, Android는 **Capacitor만** 유지
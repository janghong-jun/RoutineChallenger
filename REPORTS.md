# Routine Challenger — 작업 이력

최종 갱신: **2026-12-03**

상세 기획·스택·Phase 로드맵은 [`AGENTS.md`](./AGENTS.md), 실행 방법은 [`README.md`](./README.md).
패치·업데이트 이력은 [`docs/updates.md`](./docs/updates.md) 한 파일에 날짜별로 누적 관리한다.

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
| 데이터·루틴 스케줄 이슈 | `docs/data-routine-issues.md` |

## 남은 일·한계 (짧게)

- 웹: OS 알림 없음, 진입 시 미완료 토스트만. Android 앱의 로컬 알림과 서버/FCM 푸시는 별도
- 앱(URL 모드): 오프라인 불가, UI 변경은 **Pages 배포** 후 앱 재실행
- 향후 **DB 동기화·서버 기반 앱 푸시** (Capacitor, `AGENTS.md` 9장). 현재 구현은 서버/FCM 푸시가 아닌 로컬 알림

### 2026-11-30 (정리)

- Playwright E2E(`e2e/`, `test:e2e`) 제거 — CI 미사용, Vitest로 검증 유지

### 2026-11-30 (Expo 제거)

- 미사용 `apps/android`(Expo)·`docs/android-hybrid.md` 삭제, Android는 **Capacitor만** 유지

### 2026-11-30 (웹 안정화)

- React 19 / Next: `beforeInteractive` 스크립트 제거, 스트리밍 마커는 hydration 이후만 정리 (`ReactFrameworkMarkerCleanup`)
- 초기화·리셋: 시드 JSON **1회** 로드 플래그 (`initialDataSeed`), 리셋 후 샘플이 매번 덮어쓰이지 않도록 수정
- 모달·페이지: `--rc-inset-*` safe-area (웹 `env(safe-area-inset-*)`, Capacitor `MainActivity` 인셋 주입)
- Prettier: `endOfLine: "auto"`, Windows CRLF와 CI `format:check` 정합

### 2026-11-30 (루틴 스케줄·내 템플릿) — 이슈

**증상**

- 오늘·미래 날짜에서 예정 루틴 목록이 비음 (과거만 보임)
- 직접 만든 루틴이 「루틴 추가 → 내 템플릿」에 없음

**원인**

- 백업/데모 데이터: `status: ACTIVE`인데 전 루틴 `endDate`가 어제로 고정 → `isRoutineScheduledForDate`가 오늘 이후 제외
- `userRoutineTemplates: []` — `routines`만 있고 템플릿 테이블 비어 있음

**수정**

- `packages/core/src/routineMaintenance.ts` — 종료일 자동 해제·템플릿 백필·`normalizeAppDataSnapshot`
- `StoreProvider` 기동 시 DB 보정, `DataModal` 가져오기 시 정규화
- `CreateRoutineModal` 커스텀 생성 시 항상 내 템플릿 저장
- Vitest `routineMaintenance` 케이스 추가

**문서:** [`docs/data-routine-issues.md`](./docs/data-routine-issues.md)

### 2026-11-30 (루틴 UX)

- 난이도 **Lv 상향·Lv 하향** (별도 제한 없음, 날짜별 `RoutineRecord` 스냅샷, `difficultyManager`)
- 루틴 직접 만들기: 필드 기본값 제거·셀렉트 `선택`, 아이콘 그룹 제목 제거
- 반복 일정: **평일 반복**·**주말 반복** (`WEEKDAYS` / `WEEKENDS`, `routineScheduler`)

### 2026-11-30 (날짜별 루틴 상태·접근성)

- 날짜별 난이도 계획과 기록 스냅샷 적용. 난이도 조작은 오늘에만 허용
- 오늘 루틴 일시중지·재개를 날짜별로 저장하고, 중지한 날짜만 예정 수와 미완료 EXP 정산에서 제외
- 오늘 루틴 삭제 시 오늘부터 예정에서 제외하며, 과거 일정·실천 기록·EXP는 유지
- 과거·미래 날짜에는 난이도·일시중지·삭제 조작을 노출하지 않음
- 미래·일시중지 카드는 배경으로 구분하고, 텍스트 대비를 유지하도록 콘텐츠 불투명도 제거
- 상세 노트: [`docs/updates.md`](./docs/updates.md)

### 2026-11-30 (2027·2028 공휴일 데이터)

- 2027·2028년 노동절·제헌절을 연도별 공휴일 데이터와 공휴일 목록에 추가
- 무료 한국천문연구원 API에서 연도별 공휴일 데이터를 안전하게 갱신하는 로컬 동기화 도구 추가
- 공휴일 판정 테스트 및 상세 이력: [`docs/updates.md`](./docs/updates.md)

### 2026-11-30 (타이틀·Android)

- 타이틀 UI의 ‘해금’ 표현을 ‘획득’으로 통일하고, 상태 문구를 ‘획득’·‘미획득’으로 정리
- Android 메인 화면 뒤로가기 2회 종료 안내와 모달 우선 닫기 동작 추가
- Android 시스템 바를 투명 처리하고 `MainActivity`에서 노치·상단·하단·키보드 인셋을 전달·보정. 웹에서는 상단·좌우 safe-area를 적용하고 하단 중복 보정은 방지
- 상세 정책·변경 이력: [`docs/updates.md`](./docs/updates.md), Android 설정: [`docs/capacitor-android.md`](./docs/capacitor-android.md)

### 2026-12-03 (로컬 알림·알림 탭 복귀)

- Capacitor Local Notifications로 Android 앱의 미완료 루틴 알림을 구현. 여러 시각 예약, 테스트 알림, 알림·정확한 알람 권한 안내, 알림 채널, 예약 실패 시 비정확 알람 재시도, 기기 재부팅 뒤 예약 복구를 추가
- 알림을 눌러 앱을 실행하거나 복귀하면 데이터 초기화가 끝난 뒤 오늘 날짜로 이동하도록 처리. 알림 처리 후 `window.focus()` / `main-content.focus()`로 본문에 강제 포커스를 주던 동작은 예상치 못한 화면 이동을 일으켜 제거
- WebView 로딩이 완료되지 않을 때 스플래시가 계속 남지 않도록 12초 제한을 추가하고, 메인 프레임 로딩/HTTP 오류를 `RoutineChallenger` 로그 태그로 기록
- 초기 렌더 전에 한국 기준 오늘 날짜를 Store에 전달하고 DatePicker의 잘못된 heading 내부 마크업을 수정해 날짜 초기화 및 hydration 오류를 해결
- 알림 설정 모달을 루틴 추가 모달과 같은 반응형 고정 규칙으로 정리하고, 알림 시간을 시·분 선택 메뉴로 변경. 설정 버튼은 Android 앱에서만 노출
- 상세 동작·탭 복귀 점검 방법: [`docs/capacitor-android.md`](./docs/capacitor-android.md#로컬-알림)
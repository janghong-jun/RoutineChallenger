# Routine Challenger — 프로젝트 리포트

최종 갱신: **2026-11-29 (스플래시 AVD·워드마크)**

## 진행 현황 요약

| Phase | 내용                                                                           | 상태                       |
| ----- | ------------------------------------------------------------------------------ | -------------------------- |
| 1     | 웹 개발 환경, 모노레포, 공통 타입·스토리지·상태                                | 완료                       |
| 2     | 웹 UI, DateNavigator·DatePicker, 키보드·TalkBack 접근성                        | 완료 (후속 UI 다듬기 지속) |
| 3     | EXP 정산, 타이틀·공휴일, 중복 정산 방지·테스트                                 | 완료                       |
| 4     | 일일 마감·누락 복구, 미완료 루틴 안내(토스트)                                  | 완료                       |
| 5     | 기간별 통계, 연간 월별 달성률 차트, JSON 백업                                  | 완료                       |
| 6     | Vitest·Playwright E2E, Prettier·`format:check` CI, 정적 export, Pages workflow | 완료                       |
| 7a    | Capacitor Android APK (Pages URL WebView, 로컬 빌드)                           | 1차 완료 (유지보수 중)     |
| 7b    | Expo `apps/android` 본기능·SQLite·로컬 알림                                    | 웹 안정화 후 본 개발       |

## 산출물 맵 (참고)

| 영역                           | 경로                                                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| 코어·테스트                    | `packages/core/`                                                                                                        |
| 스토리지(IndexedDB v2, 템플릿) | `packages/storage/`                                                                                                     |
| UI 토큰·아이콘·뱃지            | `packages/ui/`                                                                                                          |
| 미완료 토스트                  | `apps/web/src/hooks/usePendingRoutineToast.ts`, `reminderPlanner.ts`                                                    |
| 날짜 피커                      | `apps/web/src/components/DateNavigator/`                                                                                |
| 루틴 만들기 모달               | `apps/web/src/components/CreateRoutineModal/`                                                                           |
| rem 스케일(좁은 뷰포트)        | `apps/web/src/app/globals.css`                                                                                          |
| 디자인 토큰                    | `apps/web/src/styles/variables.scss`                                                                                    |
| JSON 백업·가져오기·초기화      | `apps/web/src/components/DataModal/`, `apps/web/src/lib/exportJsonFile.ts` (앱 공유 저장)                               |
| TalkBack·Next 마커 정리        | `reactFrameworkMarkers.ts`, `ReactFrameworkMarkerCleanup.tsx`, `strip-next-streaming-markers.mjs`                       |
| 스크린리더 날짜 문구           | `apps/web/src/lib/formatDateA11y.ts`                                                                                    |
| Capacitor APK·브랜딩           | `apps/capacitor/`, `scripts/build-apk.mjs`, `docs/capacitor-android.md`                                                 |
| 스플래시 AVD·미리보기          | `apps/capacitor/.../splash_brand_animated.xml`, `resources/splash-preview.html`, `generate-splash-branding-wordmark.py` |
| 데모 스냅샷(전 타이틀)         | `data/fixtures/all-titles-champion.snapshot.json`, `scripts/generate-champion-snapshot.mjs`                             |
| 프로젝트 소개 문서             | `README.md` (루트)                                                                                                      |

---

## Day 01 — 2026-11-27 ~ 11-28

**기획·환경**

- 서비스 방향(EXP·타이틀·휴식일 정책) 정리
- pnpm + Turborepo 모노레포, TypeScript strict, ESLint/Prettier

**백엔드 없는 앱 골격**

- `@routine-challenger/types` · `data` · `core` · `storage`(IndexedDB) · `store`(RTK)
- Vitest 24건, Repository 패턴
- Next.js 대시보드 1차: 테마, 차트, 주간 스트릭, 루틴 체크, 모달, 타이틀 갤러리
- 정적 export·GitHub Actions(CI/Pages) 초안

**이슈**

- JSON BOM(PowerShell), pnpm esbuild allowlist

---

## Day 02 — 2026-11-28 전후

**디자인·UI 전면 개편**

- 중립 회색 + 잉크 버튼 + 초록 포인트 1색
- 이모지 → SVG `Icon`, 루틴 목록·통계·모달·바텀시트 스타일
- DateNavigator: 바텀시트/앵커 분리, 키보드 탐색·Escape·포커스 복귀
- KWCAG: `useModalAccessibility`, skip link, `:focus-visible`, `prefers-reduced-motion`

**이슈**

- 미디어쿼리 `rem` = UA 16px 기준 → 일부는 `px` 명시
- `apps/web` 단독 `pnpm dev` workspace 오류 가능 → **`apps/web/pnpm-workspace.yaml` 제거**, 루트에서만 실행
- 미사용 `page.module.css` → **삭제**

---

## Day 03 — 2026-11-29

### 기능·검증

**Phase 3 — 경험치**

- `expSettlement` 분리, RoutineCard 연동
- 중복 지급 방지, 취소 역정산·0 하한, 재완료 이력·대표 타이틀 보존 테스트

**Phase 4 — 마감·안내**

- `planDayCloseSettlements`, `koreaTime`
- 23:00 폴링/OS `Notification` 제거 → **첫 진입·새로고침 시 미완료 루틴 토스트**(3초, 닫기)
- `packages/core/src/reminderPlanner.ts` — 메시지·대상 루틴 목록만

**Phase 5 — 통계**

- `statsCalculator`, JSON import/export
- 연간 히트맵 → 월별 달성률 막대(무예정 달 구분), core 테스트 40건 수준

**Phase 6 — QA·배포**

- Playwright 스모크, CI `pnpm test`·`format:check`, 로컬 `next build`
- `.github/workflows/deploy.yml` — 빌드·아티팩트·GitHub Pages 단계 구성

**Phase 7 준비**

- `apps/android` Expo WebView 쉘, SQLite 스텁, `docs/android-hybrid.md`
- **Capacitor** `apps/capacitor` — 기본 **GitHub Pages URL** WebView, `pnpm mobile:sync`, Android 플랫폼, `docs/capacitor-android.md`

### UI·UX 후속 (Day 03 오후)

**DateNavigator / react-datepicker**

- 날짜 셀: 호버·포커스·선택 색 분리, 선택=초록, 오늘=숫자 아래 붉은 점(`dayLabel` 기준 `position`)
- 고정 `4.2rem` 제거 → 주 단위 flex·`aspect-ratio` 반응형
- 달력 열릴 때 `lockPageScroll()`(모달과 refcount 공유)
- 토큰: `--cal-day-gap`, `--cal-day-dot-size`, `--cal-day-dot-space`, `--radius-datepicker*`

**전역 타이포**

- `html` 62.5% (360px+), `max-width: 320 / 300 / 280px` 에서 비율 축소(주석에 px 환산)

**루틴 만들기 — 직접 만들기**

- IndexedDB `user_routine_templates`, export/import, 템플릿 탭(내 템플릿·추천)·편집·삭제
- 목표 형태 라벨(`TARGET_TYPE_METADATA`), 모달 a11y(`initialFocusRef`, 탭 키보드)
- **아이콘 피커**: 카테고리 색 그룹(운동→학습→자기관리→생활습관), 아이콘별 테마 색·의미 라벨(화면 표시)
- `ROUTINE_ICON_PICKER_GROUPS`, `getRoutineIconPickerLabel` (`packages/ui/src/Icon.tsx`)
- 그룹별 `iconPickerGrid` **가로 스크롤** (`nowrap`, `overflow-x: auto`)

### Day 03 — 오후 이후 (데이터·헤더·품질·문서)

**동작·버그**

- JSON 가져오기 후 헤더·갤러리 연동: `setUserProfile`에서 `unlockedTitleIds` → Redux `titles.isUnlocked` 동기화
- champion 픽스처 날짜를 **2026년·어제까지**로 재생성 (마감 정산 후 EXP·연속일 헤더 불일치 완화)
- **연속 실천일** 체크 직후 즉시 반영: `collectCompletedPracticeDates`, 기준일 `todayDate`
- **미래 날짜** 루틴 미리 완료 차단 (`planCompletionSettlement` + RoutineCard UI)
- 타이틀 갤러리 **대표 설정** 후 모달 닫힘 (`onClose()` 누락 수정)
- `CreateRoutineModal` ESLint `set-state-in-effect` — 템플릿 로드는 `.then` 콜백 패턴

**데이터 관리 UI**

- `DataModal`: **내보내기 / 가져오기 / 초기화** 3분리, 버튼 색 구분(잉크·초록·빨강)
- 초기화는 빈 `AppDataSnapshot` import 후 새로고침(빈 DB 시 기본 샘플 JSON 1회 로드 정책 유지)
- 닫기 버튼 원형·`Icon` 통일

**도구·CI·환경**

- Prettier 루트 설치, `pnpm format` / `format:check`, `eslint-config-prettier`
- CI `deploy.yml`에 **Check formatting** 단계 추가
- 사용하지 않는 `apps/web/.env.local` (`NEXT_PUBLIC_REMINDER_TEST`) 삭제

**문서**

- 루트 `README.md` 전면 재작성(서비스 소개, AI 협업 범위, 로컬 실행, `AGENTS`·`REPORTS` 링크)
- `REPORTS.md`에 Day 03 오후 후속 내용·본 문서(데이터·헤더·품질) 반영
- 완성도(웹 MVP %) 대화 정리 참고

### 미완·한계

- 웹 푸시/백그라운드 알림 없음(정책상 진입 시 토스트만)
- Playwright E2E는 스모크 위주(케이스 확대는 선택)
- Android 본기능·SQLite·알림은 Phase 7 본격 착수 전

### 다음에 보면 좋은 것 (Day 03 기준)

- CI·Pages workflow 실패 시 Actions 로그와 함께 Agent에 요청
- 좁은 단말(280px)에서 모달·피커 실기 테스트
- 기능 추가 시 `AGENTS.md`·`REPORTS.md`·`README.md` 동기화

---

## Day 04 — 2026-11-29 (Capacitor APK·배포 URL 앱)

### 기능·정책

- **앱 = WebView + GitHub Pages URL** (`capacitor.config` 기본). 웹 UI·로직은 **배포분**과 동일 출처, 네이티브(APK)만 로컬 빌드.
- **JSON 내보내기(앱)**: WebView는 `<a download>` 미지원 → `@capacitor/filesystem` + `@capacitor/share` 공유 시트로 저장 (`exportJsonFile.ts`).
- **상·하단 시스템 바**: `MainActivity` `setDecorFitsSystemWindows(true)`, 내비·상태바 색 통일, 웹 `viewport-fit` + 헤더/`mainLayout` safe-area (Pages 배포 필요).
- **브랜딩**: 헤더 로고 벡터 → 적응형 아이콘·`splash_screen.xml`, `rasterize-capacitor-icons.ps1`.
- **스플래시**: 3초 유지, 그라데이션·링 장식 drawable. **애니·워드마크**는 아래 「Day 04 스플래시 애니」 참고.

### APK 빌드·도구

- `scripts/build-apk.mjs`, 루트 `build-apk.cmd`, `apps/capacitor/android/build-apk.cmd`
- JDK 21 (`JAVA_HOME`), Gradle은 `apps/capacitor/android`에서 실행

### 이슈·해결 (체크리스트)

| 증상 / 원인                                             | 해결                                                                                                       |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| PowerShell에서 `pnpm` 실행 정책 차단                    | CMD 사용, `Set-ExecutionPolicy -Scope Process Bypass`, 또는 **`node scripts/build-apk.mjs`** (pnpm 불필요) |
| `android` 폴더에서 `node scripts/build-apk.mjs` 실패    | 스크립트는 **루트** 또는 `build-apk.cmd`                                                                   |
| CMD에서 `$env:JAVA_HOME=...` 구문 오류                  | CMD는 `set "JAVA_HOME=..."`                                                                                |
| `colors.xml` 주석에 `--` 포함                           | XML 주석 규칙 — 하이픈 연속 금지, 문구 수정                                                                |
| `pnpm format:check`가 `build/`, `.cxx/` 검사            | `.prettierignore`·`.gitignore`에 Android 산출물 제외                                                       |
| Gradle 병렬 + Studio → 파일 잠금 빌드 실패              | Studio 닫고 재빌드 또는 `gradlew clean`                                                                    |
| 앱 내보내기 후 파일 없음                                | 공유 시트로 Downloads 등에 저장 (배포 웹에 `exportJsonFile` 반영 필요)                                     |
| PC 브라우저와 앱 데이터 불일치                          | IndexedDB 출처 다름 (`github.io` vs `localhost`) — JSON 이전으로 해결                                      |
| 웹만 고쳤는데 앱 UI 안 바뀜                             | **Pages CI 배포 후** 앱 재실행 (APK 재설치 불필요)                                                         |
| `onCreate`에서 WebView null + edge-to-edge 시 상단 겹침 | `decorFitsSystemWindows(true)`를 **`super.onCreate` 전**, 웹 safe-area 병행                                |
| 구 Capacitor 기본 `splash.png` (11개) 미사용            | **`splash_screen.xml`로 대체 후 삭제**                                                                     |

### 정리·삭제 (Day 04)

- `apps/web/src/app/page.module.css`
- `apps/web/pnpm-workspace.yaml`, `apps/web/pnpm-lock.yaml` (루트 모노레포만 사용)
- `apps/capacitor/android/.../drawable*/splash.png` (레거시 기본 스플래시)

### 미완·한계 (앱)

- 배포 URL 모드에서는 **오프라인 불가** (인터넷·Pages 필요).
- Expo `apps/android` 본앱(SQLite·Expo Notifications)은 기존 Phase 7b 범위.
- Play 스토어·유료 빌드 서비스 없음.

### 로드맵 (향후 확장, 사용자 확정 2026-11-29)

초기 MVP 이후 **DB 연동 + 앱 푸시만** 검토한다 (`AGENTS.md` 9장). 카카오·다플랫폼·대규모 계정·클라우드 백업 앱 등은 범위 밖.

### 다음에 보면 좋은 것

- Pages 배포 완료 후 앱에서 safe-area·내보내기(공유) 재검증
- `pnpm format:check` 로컬 = CI와 동일하게 (빌드 폴더 생성 후에도 통과 확인)
- 기능 변경 시 `docs/capacitor-android.md` 배포 vs 개발 표 유지

---

## Day 04 — 2026-11-29 저녁 (TalkBack·웹 접근성)

### Next.js 스트리밍 마커 (앱 WebView / TalkBack)

- 증상: `<div hidden=""><!--$--><!--/$--></div>` 등 **React/Next 16 정적 HTML 마커**가 TalkBack에서 잡음처럼 읽힘.
- 대응
  - 빌드 후 `scripts/strip-next-streaming-markers.mjs` — `out/*.html`에서 hidden 셸·Suspense 주석 묶음 제거 (`web build` / `build:capacitor` 후 자동 실행).
  - 런타임: `layout` `beforeInteractive` 스크립트 + `ReactFrameworkMarkerCleanup`(MutationObserver)로 하이드레이션 후 재생성 분도 정리.
- 커밋: `88196c5`, Prettier 후속 `b2b57cf`.

### 텍스트·중복 읽기 개선 (WeeklyTracker 패턴 전역 확산)

**원칙:** 시각용 글자·아이콘은 `aria-hidden`, 의미는 **`aria-label` / `aria-valuetext` / `role="img"` 한 곳**만. `title`만으로 보조 설명하던 부분은 라벨로 통합해 TalkBack 중복 완화.

| 영역                                | 내용                                                                                                |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| `WeeklyTracker`                     | 요일·일자·인디케이터 `aria-hidden`, 버튼 `aria-label`에 상태·날짜 통합                              |
| `Header`                            | 대표 타이틀·EXP·연속일 — 컨테이너 `aria-label`, 숫자·단위 시각 전용                                 |
| `RoutineList`                       | 카테고리 탭 `aria-label`+`aria-pressed`; 달성 요약 시각 블록 숨김, `progressbar`에 `aria-valuetext` |
| `StatsOverview` / `PeriodStats`     | 도넛·막대 중앙·연도 안내 문구 시각 전용; 차트는 `aria-label`                                        |
| `RoutineCard`                       | `aria-label` 있는 액션 버튼 내부 글자 숨김, 삭제·완료 등 `title` 제거·라벨 보강                     |
| `DateNavigator`                     | `formatDateLabelA11y`, 요일 `aria-describedby`, 달력 헤더 `h3`→`p`                                  |
| `page` 토스트 / `TitleGalleryModal` | 장식 아이콘·「대표 설정」 중복 텍스트 숨김                                                          |

- 공통: `apps/web/src/lib/formatDateA11y.ts` — ISO → `YYYY년 M월 D일` (스크린리더용).

### 기타 정리 (동일일)

- `data/fixtures/*.lnk` Windows 바로가기 삭제, `.gitignore`에 `*.lnk` (`7140067`).
- **커밋:** `699e855` — 접근성 변경 + `formatDateA11y.ts`, 본 리포트 섹션 포함.

### 미완·한계 (접근성)

- ECharts SVG 내부는 여전히 `role="img"` + 요약 라벨 수준 (세부 막대/조각 포커스는 미제공).
- `react-datepicker` 달력 그리드 — 키보드·TalkBack 실기 재검증 권장 (좁은 단말·앱 WebView).

### 다음에 보면 좋은 것 (Day 04 저녁 기준)

- Pages 배포 후 **Capacitor + TalkBack**으로 헤더 → 주간 카드 → 달성률 → 차트 순 스윕.
- 거슬리는 항목(화면·순서) 알려주면 해당 컴포넌트만 추가 조정.
- 접근성 변경 커밋 후 CI `format:check` 통과 확인.

---

## Day 04 — 2026-11-29 스플래시 애니메이션 (Capacitor)

### 동작

- **중앙 아이콘 (API 31+ AVD)**: 회색 링 → 초록 링 **한 바퀴**(`trimPathEnd` ~0.92s) → 체크 그리기(~0.34s). 아이콘 뒤 **동그란 배경 없음**(`IconBackgroundColor` 투명).
- **하단 워드마크**: `windowSplashScreenBrandingImage` — 초록 점 + **ROUTINE** / **CHALLENGER** (자간·심볼 톤). **중앙에는 앱 이름 없음.**
- **종료**: `MainActivity` 3초 유지 후 **아이콘만** 페이드(`getIconView()`), 하단 워드마크는 페이드 없이 고정 표시 → 스플래시 `remove()`.
- **미리보기**: `apps/capacitor/resources/splash-preview.html` (`Invoke-Item`으로 APK 빌드 전 확인).

### 파일

| 구분      | 경로                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| AVD       | `splash_brand_vector.xml`, `splash_brand_animated.xml`, `res/anim/splash_*_draw.xml`                          |
| 하단 이름 | `splash_branding_wordmark.xml` (재생성: `python scripts/generate-splash-branding-wordmark.py`, Windows Segoe) |
| 테마·배경 | `styles.xml`, `splash_screen.xml`(중앙 로고만, halo 제거)                                                     |
| Exit      | `MainActivity.java` — `setOnExitAnimationListener`                                                            |

### 확인

- APK: 루트 `node scripts/build-apk.mjs` (JDK 21). 스플래시 변경은 **Pages 배포 불필요**.

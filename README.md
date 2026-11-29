# Routine Challenger

개인 루틴·습관 관리와 **경험치(EXP)·타이틀** 성장을 결합한 사이드 프로젝트입니다.  
서버·유료 인프라 없이 **브라우저 IndexedDB**에만 저장하고, 웹은 **Next.js 정적 export → GitHub Pages** 배포를 전제로 합니다.

> 상세 기획·기술 스택·Phase 순서는 [`AGENTS.md`](./AGENTS.md), 작업 이력은 [`REPORTS.md`](./REPORTS.md)를 참고하세요.

## 무엇을 하는 앱인가

- **루틴** 생성·수정·일시정지 (카테고리, 난이도, 반복 일정)
- **일별 실천** 체크 → EXP 지급 / 미실천(마감·복구) 차감
- **휴식일**(주말·공휴일) 별도 EXP 규칙
- **타이틀** 해금·대표 타이틀, **통계·차트**, **JSON 백업·복원**
- 웹 알림은 **OS 푸시 없음** — 앱 진입 시 **미완료 루틴 토스트**만 사용

**Android**

- **Capacitor** (`apps/capacitor`): GitHub Pages URL WebView **APK 로컬 빌드** 가능 → [`docs/capacitor-android.md`](./docs/capacitor-android.md), `gradlew assembleDebug` / `assembleRelease`
- **Expo** (`apps/android`): WebView 스캐폴드만, SQLite·로컬 알림 등 본개발은 후속

## 기술 스택 (요약)

| 구분      | 스택                                                                           |
| --------- | ------------------------------------------------------------------------------ |
| 웹        | Next.js (App Router), React, TypeScript, Redux Toolkit, SCSS Modules, ECharts  |
| 공통      | pnpm, Turborepo, Vitest, Playwright, ESLint, Prettier                          |
| 저장      | IndexedDB (`packages/storage`), JSON export/import (`schemaVersion` 2)         |
| 배포      | GitHub Actions, GitHub Pages (`GITHUB_PAGES=true` 빌드)                        |
| 모바일 앱 | Capacitor APK (Pages URL WebView), Expo 스캐폴드 — `docs/capacitor-android.md` |

## 저장소 구조

```text
apps/web          Next.js UI
apps/capacitor    Capacitor Android (APK·아이콘·스플래시)
apps/android      Expo WebView 쉘 (스캐폴드)
packages/core     EXP·마감·스트릭·통계·타이틀 판정
packages/store    Redux slices
packages/storage  IndexedDB Repository
packages/types    공통 타입
packages/ui       Icon, 뱃지, 토큰
data/             공휴일·타이틀·템플릿·fixtures
```

## 시작하기

**요구 사항:** Node.js LTS, pnpm 11.x, Git

```bash
pnpm install
pnpm dev          # 루트에서 실행 (localhost:3000)
pnpm build
pnpm lint
pnpm test         # Vitest (core 등)
pnpm test:e2e
pnpm type-check
pnpm format       # Prettier (--write)
pnpm format:check
pnpm mobile:sync      # Capacitor에 배포 URL 반영 (기본 GitHub Pages)
pnpm mobile:android       # Android Studio 열기 (SDK 필요)
# APK: apps/capacitor/android 에서 gradlew.bat assembleDebug | assembleRelease
# 보조: node scripts/build-apk.mjs  /  루트 build-apk.cmd (debug)
```

Android 앱은 **배포 URL WebView** — [`docs/capacitor-android.md`](./docs/capacitor-android.md). 번들 빌드만 필요할 때 `pnpm build:mobile`.

Windows 최초 환경 구성은 `setup.ps1`을 사용할 수 있습니다. 이후 일상 개발은 **반드시 루트**에서 `pnpm dev`를 쓰는 것이 좋습니다 (`apps/web` 단독 실행 시 workspace 경로 이슈 가능).

**데모 데이터:** [`data/fixtures/all-titles-champion.snapshot.json`](./data/fixtures/all-titles-champion.snapshot.json) — 앱 내 JSON 가져오기로 전 타이틀·장기 실천 샘플 로드. 생성은 `node scripts/generate-champion-snapshot.mjs`.

## 개발 방식

1. **모노레포** — UI는 `apps/web`, 규칙·계산은 `packages/core`, 데이터 계약은 `packages/types` / `data`.
2. **정책은 코드 밖으로** — 경험치 숫자·공휴일 목록·타이틀 조건처럼 “바뀔 수 있는 규칙”은 코드에 박아 넣지 않고 `data` 폴더에 둡니다.
   - EXP: `data/exp-config`
   - 공휴일: `data/holidays`
   - 타이틀 정의: `data/titles`
   - `packages/core`는 **같은 규칙으로 계산만** 합니다.  
     더 자세한 설명은 [`AGENTS.md`](./AGENTS.md)에서 **개발 원칙**, **경험치**, **타이틀**, **휴식일** 제목을 찾아보면 됩니다.
3. **테스트** — EXP 중복, 날짜·마감, 스트릭 등은 `packages/core/test`에서 Vitest로 검증.
4. **접근성** — 모달 포커스 트랩·스크롤 잠금(`useModalAccessibility`), skip link, `:focus-visible`.
5. **AI 보조 개발** — Cursor Agent로 구현·리팩터·CI 수정을 진행하고, 요구사항·실기 테스트 피드백으로 반복 개선 (아래 구분 참고).

## AI(Cursor Agent) 활용 구현 범위

대화형 에이전트가 **주로 작성·연결·수정**한 영역입니다. (사람이 기획·리뷰·검증을 병행)

| 영역      | 내용                                                                                                                                    |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 인프라    | Turborepo, 패키지 분리, TypeScript strict, GitHub Actions(lint/type-check/test/build), Prettier·ESLint 연동                             |
| 코어      | EXP 정산(`expSettlement`), 일일 마감 복구, 스트릭, 통계, 타이틀 판정, 미완료 루틴 메시지(`reminderPlanner`)                             |
| 스토리지  | IndexedDB Repository, 스냅샷 import/export, 사용자 루틴 템플릿 DB v2                                                                    |
| 웹 UI     | 대시보드, 루틴 카드·목록, 통계·주간 바, DateNavigator/react-datepicker 스타일·a11y, 모달 3종, 토스트                                    |
| 디자인    | 토큰(`variables.scss`), SVG `Icon`, 다크/라이트, rem 스케일(320px 이하), 아이콘 피커(카테고리 색·의미 라벨)                             |
| 모바일    | Capacitor APK·아이콘/스플래시, 앱 JSON 공유 내보내기, 시스템 바 safe-area, `gradlew assembleDebug` / Release                            |
| 품질      | Vitest 확장, Playwright 스모크, champion fixture, Prettier ignore(Android 산출물), `REPORTS.md`                                         |
| 버그 수정 | 가져오기 후 프로필·타이틀 Redux 동기화, 연속 일수 실시간 갱신, 미래 날짜 완료 차단, 타이틀 갤러리 닫기, ESLint `set-state-in-effect` 등 |

에이전트는 **`AGENTS.md`에 적힌 스택·비용·기능 범위를 벗어나지 않도록** 작업합니다.

## 개발자가 직접 한 일 (기획·검증·방향)

코드 한 줄을 전부 손으로 짠 것은 아니며, 아래는 **본인이 주도하거나 브라우저/CI에서 직접 확인·요구한** 부분을 정리한 것입니다.

| 구분           | 내용                                                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 기획·정책      | 서비스 목표(EXP·타이틀, 무료·로컬 only), Phase 우선순위, `AGENTS.md` 수준의 제약(유료 서버 금지 등) 확정                                               |
| 환경           | Node/pnpm/Git 설치, 저장소 클론, Windows에서 dev·build 실행, GitHub push 및 CI 결과 확인                                                               |
| UX 기획·피드백 | DatePicker 숫자 정렬·반응형·오늘 점·스크롤 잠금, 좁은 뷰포트 rem, 아이콘 색·라벨·가로 스크롤, 모달 닫기·포커스 형태 등 **요구 → 에이전트 구현** 사이클 |
| 동작 검증      | JSON champion 데이터 가져오기, **헤더 EXP·타이틀·연속 일수** 불일치 제보, 미래 날짜 완료 금지, 대표 타이틀 선택 시 모달 닫힘, 실기 레이아웃 확인       |
| 스타일         | 컴포넌트 SCSS(예: DateNavigator 간격·토큰) 등 IDE에서 **직접 손보는 튜닝**을 병행할 수 있음                                                            |
| 도구           | Prettier 미연동 상태 지적 후 `format` / `eslint-config-prettier` 정비 요청, `.env.local`(제거된 리마인더 테스트 변수) 불필요 확인                      |
| 문서           | `REPORTS.md` 재정리·완성도(%) 논의, README 보강 요청 (본 문서)                                                                                         |

새 기능은 보통 **「원하는 동작을 말하고 → Agent가 수정 → 본인이 실행·클릭으로 검증」** 흐름입니다.

## 현재 완성도 (참고)

웹 MVP(포트폴리오·개인 사용) 기준으로 기능 골격·정적 빌드·GitHub Pages workflow까지 갖춘 상태입니다. **E2E 확대·Expo 본개발**은 후속이며, 그 이후 향후 확장은 **`AGENTS.md` 9장**대로 **DB 연동·앱 푸시만** 검토합니다. 자세한 이력은 `REPORTS.md`를 참고하세요.

## 라이선스·배포

개인 포트폴리오용 프로젝트입니다. 배포는 GitHub Actions → GitHub Pages(`deploy.yml`)이며, 저장소 Pages 설정에 따른 URL로 공개됩니다.

## 관련 문서

- [`AGENTS.md`](./AGENTS.md) — Agent·개발자 공통 지침
- [`REPORTS.md`](./REPORTS.md) — 일자별 작업 리포트
- [`docs/capacitor-android.md`](./docs/capacitor-android.md) — Capacitor Android (권장)
- [`docs/android-hybrid.md`](./docs/android-hybrid.md) — Expo WebView (대안)
- [`data/fixtures/README.md`](./data/fixtures/README.md) — 스냅샷 픽스처

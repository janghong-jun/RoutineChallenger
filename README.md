# Routine Challenger

루틴 실천 → **EXP·타이틀** 성장. 데이터는 **IndexedDB(로컬)**만, 웹은 **GitHub Pages** 정적 배포.

- 기획·제약·Phase: [`AGENTS.md`](./AGENTS.md)
- 작업 이력(시간순): [`REPORTS.md`](./REPORTS.md)
- 업데이트 이력(단일 파일): [`docs/updates.md`](./docs/updates.md)

## 확인하기

- [웹 서비스 열기](https://janghong-jun.github.io/RoutineChallenger/)
- [Android APK 다운로드](https://github.com/janghong-jun/RoutineChallenger/releases/latest/download/app-release.apk) — 공개된 v1.0 APK를 내려받을 수 있습니다.

## 기능 요약

- 루틴·난이도·날짜별 일시중지·순서·반복, 일별 실천 → EXP (휴식일 규칙 별도)
- **하루 소감**(날짜당 1개 회고, 오늘만 편집) 및 **소감 모음** 화면
- 타이틀, 통계·차트, JSON 백업/복원 (백업 스키마 **4**, 구 버전 가져오기 시 마이그레이션)
- 미완료 안내: 웹은 **진입 시 토스트** + (설정 시) **한국 시간 예약 토스트**(탭 열림), Android는 **로컬 알림** (서버/FCM 푸시 없음). 헤더 종 아이콘에서 설정 공통

**Android:** Capacitor APK → GitHub Pages WebView ([`docs/capacitor-android.md`](./docs/capacitor-android.md)).

## 스택·구조 

Next.js · TypeScript · Redux Toolkit · ECharts · pnpm/Turborepo · Vitest

`apps/web` · `packages/{core,store,storage,types,ui}` · `data/` · `apps/capacitor`

## 시작하기

Node LTS, pnpm 11.x. **루트에서** 실행:

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build
pnpm test
pnpm mobile:sync  # Capacitor 네이티브 프로젝트 동기화 (APK 빌드는 Android Studio)
```

**Google Tag Manager (선택):** 컨테이너 ID(`GTM-…`)를 GitHub **Settings → Secrets → Actions**에 `NEXT_PUBLIC_GTM_ID`로 등록하면 Pages production 빌드에 gtm.js·dataLayer 스니펫이 삽입된다. GA4 태그는 GTM 콘솔에서 설정·게시한다. 사이트 URL은 `https://janghong-jun.github.io/RoutineChallenger/`.

Android 앱: `apps/capacitor/android`를 Android Studio로 열어 실행·APK 빌드·서명합니다 (JDK 21). 자세한 절차는 [`docs/capacitor-android.md`](./docs/capacitor-android.md)를 참고하세요.

데모 JSON: [`data/fixtures/all-titles-champion.snapshot.json`](./data/fixtures/all-titles-champion.snapshot.json)

## 개발·협업

- 규칙·공휴일·타이틀 조건은 `data/`, 계산은 `packages/core`
- 공휴일 연도 데이터는 한국천문연구원 API 동기화 도구로 갱신 가능: [사용법](./docs/updates.md#공휴일-데이터-동기화)
- 기획·실기 검증은 사용자, 구현·CI는 Cursor Agent 병행 (`AGENTS.md` 준수)
- 코드 포맷: **커밋 전** `pnpm format:check` 필수, 실패 시 `pnpm format` (Markdown은 Prettier 대상 아님, `AGENTS.md` 10장)

## 문서

| 문서 | 내용 |
| ---- | ---- |
| [`AGENTS.md`](./AGENTS.md) | 프로젝트 규칙 |
| [`REPORTS.md`](./REPORTS.md) | 시간순 작업 요약 |
| [`docs/updates.md`](./docs/updates.md) | 패치·업데이트 이력 (단일 파일에 날짜별 누적) |
| [`docs/capacitor-android.md`](./docs/capacitor-android.md) | APK·URL·스플래시 |

배포: GitHub Actions → Pages (`deploy.yml`).
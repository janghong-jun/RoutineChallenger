# Routine Challenger

루틴 실천 → **EXP·타이틀** 성장. 데이터는 **IndexedDB(로컬)**만, 웹은 **GitHub Pages** 정적 배포.

- 기획·제약·Phase: [`AGENTS.md`](./AGENTS.md)
- 작업 이력(시간순): [`REPORTS.md`](./REPORTS.md)
- 업데이트 이력(단일 파일): [`docs/updates.md`](./docs/updates.md)

## 기능 요약

- 루틴·난이도·날짜별 일시중지·순서·반복, 일별 실천 → EXP (휴식일 규칙 별도)
- 타이틀, 통계·차트, JSON 백업/복원
- 미완료 안내: 웹은 **앱 진입 시 토스트**, Android 앱은 선택형 **로컬 알림** (서버/FCM 푸시는 없음)

**Android:** Capacitor APK → GitHub Pages WebView ([`docs/capacitor-android.md`](./docs/capacitor-android.md)).

## 스택·구조 (짧게)

Next.js · TypeScript · Redux Toolkit · ECharts · pnpm/Turborepo · Vitest

`apps/web` · `packages/{core,store,storage,types,ui}` · `data/` · `apps/capacitor`

## 시작하기

Node LTS, pnpm 11.x. **루트에서** 실행:

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build
pnpm test
pnpm mobile:sync  # Capacitor에 배포 URL 반영
```

APK: `apps/capacitor/android`에서 `gradlew.bat assembleDebug` (JDK 21). 보조: `build-apk.cmd`, `docs/capacitor-android.md`.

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
| [`docs/data-routine-issues.md`](./docs/data-routine-issues.md) | 오늘·미래 루틴 미표시·내 템플릿 이슈 |

배포: GitHub Actions → Pages (`deploy.yml`).
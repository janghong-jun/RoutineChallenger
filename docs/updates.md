# Routine Challenger — 업데이트 이력

## 2026-11-30

- Android 하단 시스템 영역 처리 개선 - 네이티브에서 투명 시스템 바와 상태바·노치 인셋을 처리하고, 내비게이션 바·키보드 영역을 보정한다. 웹은 상단·좌우 인셋을 처리하며 하단 인셋 중복 보정을 하지 않는다.
- 타이틀 용어 개선 - 프로젝트 전반의 ‘해금’을 ‘획득’으로 바꾸고 타이틀 상태 문구를 ‘획득’·‘미획득’으로 통일한다.
- Android 뒤로가기 종료 UX - 메인 화면에서 뒤로가기를 누르면 종료 안내 토스트를 표시하고, 2초 안에 다시 누르면 종료한다. 모달이 열려 있을 때는 모달을 먼저 닫으며, Capacitor App 플러그인과 동기화 절차를 추가한다.
- 날짜별 루틴 관리 및 접근성 개선 - 난이도 계획과 완료·마감 기록의 난이도·목표 스냅샷을 날짜별로 관리한다. 난이도 변경은 오늘의 미완료 루틴에만 허용하고, 일시중지는 해당 날짜의 예정·달성 카운트와 미완료 EXP 정산에서만 제외한다. 삭제는 오늘 이후 일정에만 적용하며 과거 일정·기록·EXP는 보존한다. 난이도·일시중지·삭제 조작은 과거·미래 날짜에 노출하지 않고, 미래·일시중지 카드의 비활성 표시와 텍스트 대비를 개선한다.
- 2027·2028 노동절·제헌절 데이터 추가 - 공휴일 데이터와 2028년 연도 매핑을 갱신하고 공휴일 판정·이름 테스트를 추가한다.
- 공휴일 동기화 자동화 - 한국천문연구원 API를 이용하는 `pnpm holidays:sync <연도>`를 추가한다. 키는 로컬 `.env.local`에서만 사용하고, 응답 검증 실패나 빈 응답은 기존 연도 데이터를 덮어쓰지 않는다.

## 2026-12-01

- 날짜별 루틴 순서 변경 - `RoutineList`에서 오늘 루틴을 드래그 앤 드롭해 순서를 변경할 수 있다. 과거에는 해당 날짜까지 저장된 최신 순서를, 미래에는 오늘 기준 순서를 표시하며 미래 순서는 해당 날짜가 될 때까지 변경할 수 없다. 날짜별 순서는 IndexedDB와 JSON 백업·복원에 포함하고 백업 스키마 버전을 3으로 갱신한다.
- 모바일 터치 정렬 - 모바일 웹과 Capacitor WebView에서 루틴 핸들을 터치해 오늘 순서를 바꿀 수 있도록 터치 시작·이동·종료·취소 처리를 추가했다. 8px 이상 움직이면 드래그로 판정하며, 정상 종료 시 데스크톱 드래그와 같은 날짜별 저장 경로를 사용한다.

## 2026-12-03

- Android 로컬 알림 - Capacitor Local Notifications로 미완료 루틴 알림을 여러 시각에 예약하고, 시간·사용 여부를 기기에 저장한다. 알림 권한과 정확한 알람 권한을 각각 확인하며, 정확한 예약 실패 시 비정확 알람으로 재시도한다. 앱 재부팅 후 예약 복구 권한과 알림 채널도 추가했다. 서버/FCM 푸시가 아닌 기기 로컬 알림이다.
- 알림 탭 복귀 및 실행 안정화 - 알림 탭 이벤트를 받은 뒤 IndexedDB 초기화가 끝나면 오늘 날짜로 이동한다. 이전에는 `window.focus()`와 `main-content.focus()`가 화면 포커스를 강제로 옮겼지만, 예상치 못한 스크롤·포커스 이동을 막기 위해 제거했다. WebView 로딩이 끝나지 않는 경우를 위한 12초 스플래시 제한과 메인 프레임 오류 로그도 추가했다.
- 날짜 초기화·하이드레이션 수정 - 첫 렌더 전에 한국 기준 오늘 날짜를 Store에 주입해 초기 날짜 상태를 맞추고, DatePicker가 `h2` 안에 잘못된 `div`를 렌더링하던 구조를 heading role을 사용하는 요소로 바꿔 하이드레이션 마크업 오류를 해결했다.
- 알림 설정 UI - 시간 입력을 시·분 선택 메뉴로 바꾸고, 알림 설정 모달의 크기·스크롤·모바일 하단 인셋을 루틴 추가 모달과 맞췄다. (이후 2026-12-06에 웹에서도 헤더 종 아이콘 노출)

## 2026-12-06

- **하루 소감** — 날짜(YYYY-MM-DD)당 회고 1건. 오늘만 작성·수정, 과거 읽기, 미래 미표시. 루틴 목록 하단 카드와 모달, **하루 소감 모음** 모달(최신순·날짜 이동·오늘 수정). `RoutineRecord.note` 건별 메모는 범위 밖. 정책은 `data/daily-reflection-config`, 로직은 `packages/core`, 저장은 IndexedDB `daily_reflections`와 Repository.
- **JSON 스키마 4** — `dailyReflections` 필드 추가. 내보내기·가져오기·초기화 포함. 구 스키마(1~3) 가져오기 시 `migrateAppDataSnapshot`으로 4로 승격. 샘플 `data/routine-challenger.json`·`apps/web/public/data/routine-challenger.json`에 소감 예시 2일분 포함.
- **웹 미완료 토스트 알림** — Android와 동일 `localStorage` 설정(`rc_local_notification_preferences`)을 사용한다. 웹은 자동 알림을 켜면 한국 시간 기준 설정 시각에, 탭이 열려 있고 오늘·미완료 루틴이 있을 때 기존 「오늘의 루틴 알림」 토스트를 표시한다(시각당 1회, `rc_web_toast_reminder_fired`). 탭이 닫혀 있으면 표시되지 않는다. 진입·새로 고침 1회 토스트는 기존과 동일. 헤더 종 아이콘·알림 설정 모달을 웹에서도 연다(`platform=web` 안내·토스트 테스트). Android 로컬 알림·권한·정확한 알람은 `docs/capacitor-android.md` 그대로.

## 2026-12-07

- **보안 점검 반영 (로컬 앱·JSON·개발 환경)** — JSON 가져오기에 파일 크기 상한(`data/snapshot-import-config`)과 스냅샷 필드 검증(`packages/core/snapshotValidation`)을 추가했다. `__proto__` 키 거부, 배열·문자열·enum 상한, 하루 소감은 기존 `validateDailyReflectionContent`와 동일 규칙을 적용한다. `DataModal`·초기 시드 로드(`StoreProvider`)·`importSnapshot` 경로에서 `parseAppDataSnapshot`을 사용한다.
- **루틴 입력 상한** — `data/routine-input-config`와 `packages/core/routineInput`으로 제목 100자·설명 500자·단위 20자를 검증하고 `CreateRoutineModal`에 연결했다.
- **웹 CSP** — GitHub Pages·WebView 공통 기본 정책을 `apps/web/src/lib/contentSecurityPolicy.ts`에 두고 `layout.tsx` 메타 태그로 적용한다.
- **Android 백업** — `AndroidManifest`의 `allowBackup`을 `false`로 변경했다. APK를 다시 빌드해야 기기에 반영된다.
- **의존성 audit 0건** — `pnpm-workspace.yaml` overrides(`cross-spawn`, `tar`, `vite`, `esbuild`, `minimatch`), Vitest 5·Vite 6.4, `@capacitor/cli` 7.6.x로 dev transitive 취약점을 정리했다. CI에 `pnpm audit --prod`와 전체 `pnpm audit --audit-level=high` 단계를 추가했다.

## 2026-12-08

- **Android v1.0 공개** — GitHub Releases에 `v1.0`과 `app-release.apk`를 등록하고 README에 웹 서비스 및 APK 다운로드 링크를 추가했다.
- **날짜 유형 배지 정리** — 날짜 탐색기에서 일반 평일의 ‘평일’ 배지는 숨기고 공휴일명 배지는 유지한다. 주말 휴식일은 요일명과 중복되지 않도록 계속 숨긴다.
- **푸터 저작권 안내** — 페이지 하단을 코드·디자인·콘텐츠의 무단 복제·배포 금지 문구로 변경했다.
- **Android 빌드 버전 정합** — Android Gradle Wrapper를 8.9로 복원해 AGP 8.7.2와 맞추고, Android 문서에 버전을 기록했다.
- **올 타이틀 데모 픽스처 스키마 4** — 빈 날짜별 계획·순서·하루 소감 배열과 실천 당시 난이도·목표 스냅샷을 포함하고, 생성 스크립트와 가져오기 검증 테스트를 함께 갱신했다.

## 2026-12-09

- **CSP** — Pretendard(jsDelivr) `font-src` 허용, meta CSP에서 무시되는 `frame-ancestors` 제거.
- **React #418 (HTML)** — 빌드 후 `strip-next-streaming-markers`가 제거하던 Next hidden 스트리밍 마커를 DOM에 유지하고, 스크린리더 정리는 `ReactFrameworkMarkerCleanup`만 사용.

## 2026-12-10

- **Supabase 인증 · 클라우드 동기화 (웹)** — `apps/web`에 이메일·비밀번호 로그인(`AuthProvider`), 계정별 JSON 스냅샷 테이블 `user_app_snapshots`, 로그인 시 클라우드↔로컬 캐시 병합을 추가했다. 환경 변수 `NEXT_PUBLIC_SUPABASE_URL`·`NEXT_PUBLIC_SUPABASE_ANON_KEY`가 있을 때만 활성화되며, 없으면 기존처럼 로그인 없이 IndexedDB만 사용한다. 설정·SQL·배포는 `docs/supabase-setup.md`.
- **자동 클라우드 동기화** — 로그인 후 Redux 상태 변경 시 약 2.5초 디바운스로 Supabase에 업로드하고, 탭 숨김·로그아웃 시 즉시 업로드한다(`cloudAutoSync.ts`). 실패 시 데이터 관리 모달에 안내하며 **지금 동기화**로 수동 재시도할 수 있다.
- **계정 · 데이터 UI** — Supabase 모드에서 JSON 내보내기·가져오기·초기화는 숨기고, 계정 이메일·비밀번호 변경·로그아웃만 제공한다. 헤더 저장 아이콘 안내 문구를 클라우드 모드에 맞게 변경했다.
- **인증 데모 앱** — `apps/auth`(Vite)는 Supabase 인증 단독 검증용으로 유지한다. 일반 사용은 `pnpm dev`의 메인 웹(3000)만 쓰면 된다.
- **GitHub Pages CI** — `deploy.yml` 빌드에 `NEXT_PUBLIC_SUPABASE_URL`·`NEXT_PUBLIC_SUPABASE_ANON_KEY` secrets 주입(비어 있으면 Supabase 비활성 빌드).
- **개발 환경** — 루트 `.npmrc`에 `pm-on-fail=ignore`, `scripts/dev.mjs`가 레포 루트에서 pnpm을 실행하도록 정리(로컬 pnpm 버전 차이 완화).

## 2026-12-14

- **Capacitor `server.url` 버전 관리** — `capacitor.config.json`을 gitignore에서 빼어 기본 Pages URL이 APK에 포함되도록 했다. `mobile:sync` 없이 빌드해도 로컬 구버전 번들만 뜨는 문제를 줄인다. 트러블슈팅은 `docs/capacitor-android.md`.
- **Android 뒤로가기 — 오버레이 우선** — 모달·달력·중첩 팝업이 열려 있을 때 뒤로가기로 먼저 닫고, 메인 화면에서만 종료 안내 토스트 후 두 번째 누름으로 종료한다. 웹은 `apps/web/src/lib/nativeBack.ts`·`useModalAccessibility`·`NativeBackBridge`로 스택을 관리하고, APK는 `MainActivity`가 `window.__rcNativeBack()`을 호출한다. **APK 재빌드**가 필요하다 (`docs/capacitor-android.md`).
- **GitHub Pages Supabase 배포 안내** — Secrets에 `NEXT_PUBLIC_SUPABASE_*`만 넣으면 되며 `VITE_*`는 `apps/auth` 데모 전용이다. 배포 후에도 로그인이 없으면 Secrets 누락·재빌드 미실행을 의심하도록 `docs/supabase-setup.md` 트러블슈팅을 정리했다.
- **여러 PC 개발 — `.env.local` 누락** — env는 Git 제외. 새 PC에서 `apps/web/.env.local` 등을 만들지 않으면 로컬은 로그인 없이 보이고, `mobile:sync`·APK 빌드 PC가 다르면 구번들 WebView APK가 나올 수 있다. 체크리스트·경로는 `apps/web/.env.example`, `docs/supabase-setup.md` §3, `docs/capacitor-android.md` §1.

## 2026-12-11

- **클라우드 계정 데이터 가져오기 숨김** — Supabase 로그인 모드에서는 JSON 가져오기 기능을 숨기고, 가져오기 확인 문구와 처리에서 클라우드 데이터 교체 안내·즉시 업로드를 제거했다. 로컬 모드의 JSON 가져오기는 유지한다.
- **비밀번호 변경 팝업** — 계정 설정에서 별도 팝업으로 전환해 기존 비밀번호를 먼저 확인한 뒤 새 비밀번호와 확인값을 검증한다. 현재 비밀번호 인증 시 로그인 이메일을 사용하고, 인증된 계정이 현재 세션 계정과 일치하는지도 확인한다.
- **비밀번호 찾기 팝업** — 로그인 화면과 계정 설정의 버튼에서 안내 팝업을 연다. 팝업에서 `kbhj0729@gmail.com`으로 문의할 수 있으며, 계정 설정 팝업을 중첩하지 않고 화면을 전환한다.
- **Supabase 비밀번호 재설정** — 로그인 이메일로 재설정 메일을 요청하고, `PASSWORD_RECOVERY` 이벤트 이후 새 비밀번호와 확인값을 입력할 수 있도록 했다. 재설정 오류·만료 링크 안내와 현재 사이트 URL로 돌아오는 경로를 추가했다. Site URL·Redirect URLs 설정은 `docs/supabase-setup.md`를 따른다.
- **웹 분석·태그 관리 기능 제거** — 웹 분석 태그 삽입 코드와 관련 환경 변수·배포 설정·CSP 허용 도메인·사용 안내를 제거했다.
- **로그인 자동 유지 선택** — 로그인 화면의 자동 로그인 체크로 세션 저장 방식을 선택한다. 기본은 기존과 같은 브라우저 재시작 후 유지이며, 해제하면 현재 탭 세션으로 제한한다.
- **모바일 웹 APK 안내** — Android 휴대전화 브라우저에 최신 공개 APK 다운로드 배너를 표시한다. Capacitor 앱·iOS·데스크톱에서는 숨기며, 사용자가 배너를 닫을 수 있다.

## 공휴일 데이터 동기화

- 한국천문연구원 「특일 정보」 API를 사용하는 로컬 동기화 도구: `pnpm holidays:sync <연도>`
- API 안내·키 발급: [공공데이터포털 — 한국천문연구원_특일 정보](https://www.data.go.kr/data/15012690/openapi.do)
- 서비스 키는 공공데이터포털에서 발급하고 `.env.example`을 `.env.local`로 복사해 `KASI_SERVICE_KEY`에 설정한다. `.env.local`은 Git에서 제외한다.
- API 키는 개발 PC에서만 사용하며, 브라우저 코드·빌드 결과·생성된 연도 데이터에 포함하지 않는다.
- 동기화 도구는 API 응답이 모두 정상인지 확인한 뒤 해당 연도 TypeScript 파일과 연도 인덱스를 갱신한다. 실패하거나 응답이 비어 있으면 기존 데이터를 덮어쓰지 않는다.
- 임시공휴일·사용자 지정 휴일은 연도별 API 동기화 대상과 분리해 `MANUAL_TEMPORARY_HOLIDAYS` 및 IndexedDB에서 관리한다.

```powershell
Copy-Item .env.example .env.local
# .env.local의 KASI_SERVICE_KEY에 발급받은 Decoding 키를 입력
pnpm holidays:sync 2028
```

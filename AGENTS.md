# Routine Challenger — AI Agent Project Instructions

## 1. 프로젝트 개요

Routine Challenger는 사용자의 자기관리 및 습관 형성을 지원하는 개인 루틴 관리 서비스다.

단순한 할 일 관리 앱이 아니라, 매일 실천한 기록을 경험치(EXP)로 축적하고 특정 조건을 충족하면 타이틀을 획득하는 성장형 서비스다.

개발 목적은 이직을 위한 개인 사이드 프로젝트 및 기술 역량 증명이다.

상용 서비스 운영이나 수익화가 목적이 아니며, 모든 개발 및 배포 환경은 무료 사용을 원칙으로 한다.

초기 개발은 웹을 중심으로 진행하고, 웹 버전 완성 후 Android 앱으로 확장한다.

## 2. 기술 스택

### Web

- React 19.3
- Next.js 16.4.6 (App Router, static export)
- TypeScript 5.x (strict)
- Redux Toolkit 2.15.x / React-Redux 9.3.x
- SCSS / CSS Modules (Sass 1.108.x)
- Apache ECharts 6.1 / echarts-for-react 3.1
- IndexedDB (`idb` 8.0.4)
- Supabase JS 2.120.x: 환경 변수가 있을 때만 이메일 인증·계정별 JSON 스냅샷 동기화

### Android (Capacitor)

- Capacitor 7 (`apps/capacitor`, 현재 패키지 7.4.x)
- GitHub Pages URL WebView (기본) 또는 정적 `webDir` 번들
- APK 빌드·서명·배포는 Android Studio에서 수행
- 앱 데이터: WebView 내 **IndexedDB** (웹과 동일 출처·스키마)
- 로컬 알림: `@capacitor/local-notifications` 7.0.7
- 서버/FCM 앱 푸시는 현재 미구현이며 향후 확장 항목

### Development

- pnpm 11.1.3 / Turborepo 2.11.x
- Vitest 5.1.x (현재 `packages/core` 단위 테스트)
- ESLint 9 / Prettier 3.10.x
- Git
- Visual Studio Code

### Deployment

- GitHub
- GitHub Actions (CI Node.js 22)
- GitHub Pages
- Android Studio / Gradle (Capacitor APK 로컬 빌드)

## 3. 비용 및 운영 제한

- 유료 도메인 사용 금지
- 유료 서버 사용 금지
- 유료 데이터베이스 사용 금지
- 유료 API 사용 금지
- 유료 모바일 빌드 서비스 사용 금지
- 별도 백엔드 서버 구축 금지
- Supabase Auth·PostgreSQL 동기화는 환경 변수로 활성화하는 선택 기능이며, 무료 요금제 범위에서만 사용한다.
- Supabase 설정이 없으면 계정 없이 IndexedDB 로컬 저장만 사용한다.
- 웹 앱 자체에 서버 런타임을 추가하지 않는다. GitHub Pages 정적 웹에서 외부 Supabase API를 호출하는 선택 구성만 허용한다.
- 웹은 GitHub Pages를 통해 배포
- Android APK는 Android Studio를 이용해 로컬에서 빌드·서명·배포
- 무료 라이브러리와 오픈소스 우선 사용

### 개발 환경 설치 원칙

- 초기에는 웹 개발에 필요한 프로그램만 설치한다.
- Android Studio, Android SDK, Android Emulator 등 모바일 개발 도구는 웹 개발이 완료되고 Android 개발을 시작할 때 설치한다.
- 모바일 개발 도구 설치가 필요한 시점에 AI Agent가 설치 대상, 설치 순서, 환경 설정 및 정상 설치 확인 방법을 안내한다.
- 개발 단계에 필요하지 않은 프로그램을 미리 설치하지 않는다.

## 4. 서비스 핵심 기능

### 4-1. 루틴 관리

- 운동, 학습, 자기관리, 생활습관 카테고리 제공
- 기본 루틴 템플릿 제공
- 사용자 직접 루틴 생성
- 루틴 수정 및 삭제
- 루틴 표시 순서는 날짜별 `RoutineDayOrder`로 관리하며, `RoutineList`에서 오늘 순서만 드래그 앤 드롭으로 변경 가능
- 과거는 해당 날짜까지 저장된 최신 순서, 미래는 오늘 기준 순서를 표시하며 미래 순서는 해당 날짜가 될 때까지 변경 불가
- 오늘 루틴은 날짜별로 일시중지·재개 가능하며, 일시중지한 날짜만 예정·달성 카운트와 미완료 EXP 정산에서 제외
- 난이도 변경·일시중지·재개·삭제는 오늘만 가능
- 루틴 삭제 시 오늘부터 예정에서 제외하고, 과거 일정·실천 기록·EXP는 보존
- 매일·평일·주말·특정 요일 반복 설정
- 목표 시간 및 횟수 관리
- 루틴별 시작일 및 종료일 관리
- 과거 실천 기록 보존
- 루틴을 삭제하거나 날짜별 일시중지해도 기존 기록은 유지

### 4-2. 난이도 관리

- 새 루틴은 Lv.1(입문)에서 시작
- 난이도 상승·하향 조건 없음 — Lv.1~5를 사용자가 한 단계씩 직접 선택 (**오늘**·미완료일만 변경)
- **난이도는 목표 수치와 무관** (목표는 루틴 생성 시 설정)
- **과거·오늘**은 날짜별 `RoutineDayDifficulty`로 Lv 관리 (`routine.difficultyLevel`은 생성 시 기본값만)
- **오늘만** Lv 상·하향 UI 가능 (해당 날짜 일별 계획만 갱신)
- **미래**는 실천·Lv 편집 불가, 표시만 **오늘 effective Lv**와 동기화(미리보기)
- **완료·마감** 시 `RoutineRecord`에 그날 `difficultyLevel`·`targetValue` 스냅샷 저장 (과거는 고정)

### 4-3. 경험치(EXP) 시스템

포인트나 레벨 시스템은 사용하지 않는다.

모든 성장 보상은 경험치(EXP)를 기준으로 관리한다.

기본 정책:

- 루틴 성공 시 경험치 획득
- 평일(월~금, 법정 공휴일이 아닌 날) 미실천 시 경험치 차감
- 휴식일(토·일·공휴일) 성공 시 평일 성공보다 높은 경험치 지급
- 휴식일 미실천 시 평일 실패보다 낮은 경험치 차감
- 경험치 최솟값은 0
- 경험치 변동 내역을 별도로 저장
- 동일한 날짜와 루틴에 대한 중복 지급 및 중복 차감 방지
- 기록 수정 및 삭제 시 경험치 정산 처리
- 실제 실천 기록과 경험치 변동 내역을 분리하여 관리

경험치 보상 및 차감 수치는 추후 밸런싱을 통해 확정한다.

초기 구현 시 경험치 수치를 비즈니스 로직에 직접 하드코딩하지 않고 별도의 설정으로 관리한다.

### 4-4. 타이틀 시스템

레벨 시스템은 사용하지 않는다.

경험치 및 실천 조건을 충족하면 타이틀을 획득하는 구조로 설계한다.

- 여러 타이틀 동시 보유 가능
- 대표 타이틀 선택 가능
- 획득한 타이틀은 영구 보존
- 경험치가 차감되어도 이미 획득한 타이틀은 회수하지 않음
- 누적 실천일, 연속 실천일, 카테고리별 실천, 경험치 등으로 획득 조건 설정
- 타이틀 획득 조건은 별도 데이터로 관리

타이틀 예시:

- 첫걸음
- 작은 실천가
- 꾸준한 실천가
- 습관 형성자
- 성실한 도전자
- 흔들림 없는 의지
- 자기관리 전문가

구체적인 획득 조건과 명칭은 개발 과정에서 조정할 수 있다.

### 4-5. 휴식일 관리

기본 휴식일은 대한민국 공휴일과 대체공휴일이다.

- 대한민국 법정 공휴일 적용
- 대체공휴일 적용
- 임시공휴일 수동 등록
- 연도별 공휴일 데이터 소스 관리
- 별도 관리자 기능은 만들지 않음
- 토요일과 일요일은 각각 휴식일로 처리하며 공휴일과 동일한 EXP 보상 및 차감 규칙 적용 (UI에서는 토·일·공휴일·평일을 구분해 표기)
- 개인 지정 휴식일은 향후 확장 대상으로 남겨둠

공휴일 데이터는 연도별 TypeScript 데이터 파일 등으로 관리한다.

임시공휴일이나 새롭게 지정된 대체공휴일은 소스 코드에서 직접 추가할 수 있도록 설계한다.

공휴일이라고 해서 루틴을 자동 면제하지 않는다.

휴식일에도 루틴 실천 여부를 기록하며, 평일과 다른 경험치 보상 및 차감 규칙을 적용한다.

### 4-6. 일일 마감 및 리마인더

하루의 기준은 대한민국 시간대(Asia/Seoul)를 기본으로 한다.

- 하루 시작: 00:00
- 하루 마감: 자정
- 오늘 남은 루틴이 있으면 페이지 첫 진입 또는 새로 고침 시 미완료 루틴을 토스트로 안내
- 이미 완료한 루틴은 안내 대상에서 제외
- 토스트는 약 5초 노출 후 사라지며 닫기 버튼으로 즉시 닫을 수 있다
- 앱 종료 및 재실행 후에도 날짜별 결과 복구
- 중복 마감 처리 및 중복 경험치 정산 방지

자정에 실행되는 타이머만으로 결과를 확정하지 않는다.

사용자가 앱을 다시 실행했을 때 누락된 날짜의 실천 여부와 경험치 정산을 복구할 수 있도록 설계한다.

- 웹은 OS 푸시 대신 **토스트**로 미완료를 안내한다.
  - **진입·새로 고침**: 오늘 화면이고 미완료 루틴이 있으면 세션당 1회 토스트
  - **예약 알림**(설정에서 켬): 한국 시간 기준 선택 시각에, **브라우저 탭이 열려 있고** 오늘·미완료가 있을 때 토스트 (시각당 1회). 알림 시각·사용 여부는 `localStorage`(`rc_local_notification_preferences`)에 저장하며 Android 앱과 같은 키·형식을 공유한다
- Android(Capacitor)는 **로컬 알림**(백그라운드·탭 닫힘 시에도 기기 알림). 상세는 `docs/capacitor-android.md`
- **서버/FCM 푸시**는 현재 미구현이며, 향후 확장(9장)에서 Android **앱 푸시**만 검토한다

### 4-7. 하루 소감 (일별 회고)

루틴별 메모가 아니라 **날짜(YYYY-MM-DD)당 소감 1개**이다.

- 용도: 그날 루틴을 마친 뒤 하루 전체에 대한 짧은 회고 (권장·상한은 `data/daily-reflection-config`)
- **오늘만** 작성·수정. 과거는 읽기 전용, 미래 날짜는 작성·표시하지 않음
- 오늘이면 미완료 루틴 여부와 무관하게 작성 가능
- UI: 루틴 목록 아래 「오늘/그날의 소감」 카드, 작성·수정 모달, **하루 소감 모음** 모달(날짜별 목록·해당 날짜로 이동)
- `RoutineRecord.note` 건별 메모 UI는 범위 밖
- IndexedDB `daily_reflections`, JSON 백업·복원·초기화 포함 (스키마 4)

### 4-8. 통계

다음 통계 기능을 제공한다.

- 일간 조회
- 주간 조회
- 월간 조회
- 연간 조회
- 전체 누적 조회
- 경험치 변화
- 루틴 성공률
- 누적 실천일
- 연속 실천 기록
- 카테고리별 통계
- 날짜별 실천 기록

차트 라이브러리는 Apache ECharts를 사용한다.

주요 차트:

- 달력 히트맵
- Line Chart
- Bar Chart
- Donut Chart
- Radar Chart

웹에서는 echarts-for-react를 활용한다.

Android(Capacitor WebView)에서는 웹과 같이 echarts-for-react로 ECharts를 표시한다.

차트 데이터 계산 로직은 공통 패키지에서 관리한다.

## 5. 데이터 저장 및 백업

### Web

- IndexedDB 사용
- 저장소 접근은 Repository 패턴으로 추상화
- UI에서 IndexedDB에 직접 접근하지 않음

### Android (Capacitor WebView)

- 루틴·실천 등 앱 데이터는 **IndexedDB** (웹과 동일, Pages 출처 기준)
- 저장소 접근은 Repository 패턴 유지 (`packages/storage` IndexedDB 구현)
- 오프라인 번들·로컬 전용 저장이 필요해지면 그때 Capacitor·저장 전략을 별도 확정

### 공통 정책

- 테마 설정은 브라우저 localStorage에 저장한다.
- 로컬 모드의 루틴·실천 기록·경험치·타이틀·휴일·하루 소감은 IndexedDB에 저장한다.
- Supabase 설정 모드에서는 계정별 클라우드 JSON 스냅샷이 정본이며 IndexedDB는 로컬 캐시로 사용한다. 로그인 시 계정별 캐시를 분리하고 클라우드·로컬 스냅샷을 동기화한다.
- Supabase 인증과 클라우드 동기화는 `NEXT_PUBLIC_SUPABASE_URL` 및 `NEXT_PUBLIC_SUPABASE_ANON_KEY`가 설정된 경우에만 활성화한다. 별도 앱 서버는 두지 않는다.
- 로그인 화면의 자동 로그인 선택은 세션 저장소를 제어한다. 선택 시 `localStorage`, 해제 시 `sessionStorage`를 사용하며 기본값은 기존 동작과 같이 선택 상태다.
- IndexedDB 데이터베이스 버전은 현재 5이며, JSON 백업 스키마 버전 4와 별도로 관리한다.
- 알림 시각·자동 알림 사용 여부(웹 토스트·Android 로컬 알림 공통 설정)는 `localStorage`에 저장한다.
- GitHub API나 Git에 앱 사용자 데이터를 저장하지 않는다.
- 로컬 모드에서는 JSON 내보내기·가져오기를 제공한다. Supabase 계정 모드에서는 JSON 내보내기·가져오기·초기화를 제공하지 않는다.
- JSON을 가져오는 경로는 형식·스키마 검증 후 사용자 확인을 받는다.
- 백업 스키마는 현재 4이며 구 스키마 마이그레이션과 입력 검증을 유지한다.
- IndexedDB가 비어 있을 때만 로컬 초기 데이터 JSON을 1회 불러올 수 있다.
- 웹과 Android에서 공통 데이터 구조 유지
- 데이터 구조 버전(schema version) 관리
- 추후 데이터 구조 변경에 대비한 마이그레이션 고려
- 저장소 Repository와 비즈니스 로직을 분리해 IndexedDB 접근을 UI에서 직접 처리하지 않는다.

## 6. 아키텍처

모노레포 구조를 사용한다.

```text
routine-challenger/
├── apps/
│   ├── auth/
│   │   └── Supabase 인증 검증용 Vite 데모
│   ├── web/
│   │   └── Next.js
│   └── capacitor/
│       └── Capacitor Android (APK)
│
├── packages/
│   ├── core/
│   │   └── 루틴 및 성장 관련 비즈니스 로직
│   ├── types/
│   │   └── 공통 타입
│   ├── store/
│   │   └── Redux Toolkit
│   ├── storage/
│   │   ├── indexeddb/
│   │   └── sqlite/ (인터페이스 초안, 현재 구현되지 않음)
│   └── ui/
│       └── 공통 UI 요소 (필요한 범위에서만 공유)
│
├── data/
│   ├── holidays/
│   ├── routine-templates/
│   └── titles/
│
├── .github/
│   └── workflows/
│
├── docs/
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

### 공통으로 공유할 기능

- 루틴 계산
- 일정 계산
- 경험치 계산
- 타이틀 판정
- 휴식일 판정
- 통계 계산
- 공통 타입 및 데이터 모델

웹과 Android의 UI는 분리한다.

비즈니스 로직은 공통 패키지에서 관리하여 동일한 규칙이 적용되도록 한다.

공통 UI는 플랫폼별 구현 차이를 고려하여 무리하게 공유하지 않는다.

## 7. 개발 원칙

1. TypeScript strict 모드를 사용한다.
2. any 사용은 가급적 금지한다.
3. 비즈니스 로직과 UI를 분리한다.
4. 웹과 Android에서 공통 비즈니스 로직을 재사용한다.
5. Redux Toolkit으로 전역 상태를 관리한다.
6. 저장소 접근을 UI에서 직접 처리하지 않는다.
7. 핵심 계산 로직은 Vitest로 테스트한다.
8. 경험치 중복 지급 및 날짜 계산 오류를 방지한다.
9. 과거 실천 기록은 보존한다.
10. 무료 라이브러리와 오픈소스를 우선한다.
11. 임의로 기술 스택을 변경하지 않는다.
12. 새로운 유료 서비스 도입을 제안하거나 적용하지 않는다.
13. 기존 기능을 임의로 삭제하거나 변경하지 않는다.
14. 주요 정책은 설정 및 데이터로 관리한다.
15. 코드 난이도는 유지보수가 가능하고 이해하기 쉬운 수준으로 유지한다.
16. 불필요하게 복잡한 추상화나 과도한 라이브러리 도입을 피한다.
17. SCSS와 CSS의 style 속성은 다음 순서로 작성한다.
    - position, inset, top/right/bottom/left, z-index
    - display, flex/grid 관련 속성, align/justify 관련 속성
    - gap, width/height, min/max width/height
    - margin, padding
    - overflow
    - font, line-height, letter-spacing, text 관련 속성
    - color
    - background 및 background-* 속성
    - border 및 border-* 속성
    - border-radius
    - box-shadow, text-shadow
    - opacity, cursor
    - vendor/compatibility 속성
    - transform, transition, animation
18. 새 스타일을 추가하거나 기존 스타일 순서를 수정할 때 모든 SCSS와 CSS 파일에 동일한 속성 순서 규칙을 적용한다.

## 8. 개발 순서

### Phase 1. 웹 개발 환경 구축

1. 개발 환경 설치 및 확인
2. pnpm 및 Turborepo 기반 모노레포 구축
3. Next.js 프로젝트 생성
4. TypeScript 및 기본 개발 설정
5. ESLint 및 Prettier 설정
6. GitHub 저장소 연결

### Phase 2. 공통 구조 및 루틴 기능

1. 공통 타입 및 데이터 구조
2. 폴더 구조 및 아키텍처 구성
3. 기본 UI 및 화면 설계
4. 루틴 생성 및 관리
5. 루틴 반복 일정 계산
6. 난이도 해제 및 관리

### Phase 3. 성장 시스템

1. 휴식일 및 공휴일 관리
2. 경험치 시스템
3. 경험치 변동 이력
4. 중복 정산 방지
5. 타이틀 시스템
6. 타이틀 획득 조건 관리

### Phase 4. 실천 및 알림

1. 일일 실천 기록
2. 일일 마감 처리
3. 날짜별 결과 복구
4. 미달성 루틴 판정
5. 리마인더 기능

### Phase 5. 통계 및 데이터 관리

1. 일간/주간/월간/연간 통계
2. Apache ECharts 적용
3. 달력 히트맵
4. IndexedDB 적용
5. JSON 내보내기 및 가져오기
6. 데이터 유효성 검사

### Phase 6. 웹 테스트 및 배포

1. Vitest 단위 테스트
2. 주요 기능 통합 테스트(Vitest)
3. Next.js 정적 내보내기 설정
4. GitHub Actions CI/CD 구성
5. GitHub Pages 배포
6. 실제 배포 환경 검증

GitHub Pages 배포는 Next.js 정적 내보내기(output: 'export')를 기준으로 한다.

Next.js 서버 런타임은 필요하지 않다. Supabase 환경 변수를 설정한 배포본만 브라우저에서 외부 Supabase Auth·DB API를 사용하며, 변수가 없으면 로컬 IndexedDB 모드로 동작한다.

### Phase 7. Android 확장

웹 버전의 주요 기능이 완성된 후 진행한다.

**Capacitor APK**(`apps/capacitor` · `docs/capacitor-android.md`)는 GitHub Pages URL WebView와 로컬 알림을 포함해 **1차 완료**다.

유지·보강 예: 아이콘·스플래시·safe-area, JSON 공유 내보내기, (선택) `webDir` 오프라인 번들.

Android 빌드: JDK 21, Android Studio, AGP 8.7.2. 현재 Gradle Wrapper는 9.7.1이며, Android 문서의 8.9 안내와 일치하지 않으므로 Android 빌드 전 호환 버전을 확인한다.

GitHub Pages 웹은 Android 휴대전화 브라우저 접속 시 최신 공개 APK 다운로드 안내를 표시한다. Capacitor 앱·iOS·데스크톱에는 표시하지 않으며, APK 설치는 사용자가 직접 진행한다.

### Android 앱 요건

**화면 방향**

- 앱은 세로(portrait) 모드로 고정한다. 기기를 가로로 돌려도 화면은 회전하지 않는다.
- 태블릿·폴더블 등 큰 화면 기기(Android 16 이상)는 OS 정책상 고정이 무시될 수 있으므로, 가로 폭에서도 레이아웃이 깨지지 않아야 한다.

**시스템 영역 (상태바·노치·내비게이션 바)**

- 내비게이션 3버튼·제스처 모드 모두에서 하단 시스템 영역이 앱 색으로 채워져야 한다.
- 하단 영역(내비바·키보드)은 네이티브(`MainActivity`)가 처리하며, 웹 CSS에서 하단 인셋 보정을 추가하지 않는다.
- 노치·상태바 영역은 상단 인셋을 웹에서 처리한다.

**뒤로가기**

- 모달·달력·알림 설정 등 **오버레이가 열려 있으면** 뒤로가기로 **먼저 닫는다**(중첩 시 맨 위부터). 웹은 `nativeBack.ts`·`useModalAccessibility`, 네이티브는 `MainActivity`에서 `window.__rcNativeBack()` 호출.
- **메인 화면**에서 뒤로가기를 누르면 종료 안내 토스트를 2초간 표시한다.
- 토스트가 떠 있는 동안 한 번 더 누르면 앱을 종료한다.
- TalkBack 사용 시 안내 문구를 음성으로 읽어준다.

위 항목은 네이티브(APK) 변경이므로 반영하려면 Android Studio에서 APK를 다시 빌드해야 한다. 상세 원인·절차는 `docs/capacitor-android.md`를 따른다.

## 9. 향후 확장

선택적 Supabase Auth·클라우드 DB 스냅샷 동기화는 웹에 구현되어 있다. 웹·Android 핵심 기능이 안정화된 뒤 추가 확장으로 검토할 항목은 **Android 앱 푸시**다.

1. **앱 푸시** — Android 앱 푸시 알림(미완료·마감 등). 현재 Android 로컬 알림과는 구분하며 서버/FCM 구현은 미포함이다.

**이번 로드맵에 넣지 않는 것:** 카카오톡·성장 리포트 DM, 소셜/대규모 계정 체계, 클라우드 백업 상품, iOS·타 플랫폼, 그 외 부가 서비스.

새 유료 인프라를 도입하지 않으며, 앱 푸시는 무료·오픈소스 우선 원칙 안에서 착수 시점에 스택을 확정한다.

## 10. AI Agent 작업 지침

1. 기존 기획과 기술 스택을 최우선으로 따른다.
2. 구현 전에 기존 코드와 디렉터리 구조를 확인한다.
3. 기존 기능을 임의로 삭제하거나 변경하지 않는다.
4. 작업은 기능 단위로 나누어 진행한다.
5. 각 기능은 타입, 비즈니스 로직, UI, 저장소를 구분한다.
6. 공통 계산 로직은 packages/core에서 관리한다.
7. 주요 정책은 코드에 직접 하드코딩하지 말고 설정 및 데이터로 관리한다.
8. 공휴일은 연도별 데이터로 관리한다.
9. 경험치 및 타이틀 계산은 반드시 테스트한다.
10. 날짜 계산, 중복 정산, 기록 수정에 대한 테스트를 작성한다.
11. 무료 도구와 오픈소스를 우선 사용한다.
12. 임의로 기술 스택을 변경하지 않는다.
13. 불필요한 유료 서비스나 서버 도입을 제안하지 않는다.
14. 사용자가 이해할 수 있는 수준으로 코드를 작성한다.
15. 구현 후 변경된 파일과 주요 변경 내용을 정리한다.
16. 실행 및 빌드 오류가 없는지 확인한다. TypeScript·Vitest·lint와 함께 **Prettier**(`pnpm format:check`) 통과를 포함한다.
17. **커밋·푸시 전** 반드시 저장소 루트에서 `pnpm format:check`를 실행한다. 실패 시 `pnpm format`으로 자동 수정 후 다시 검사해 통과할 것. CI(`.github/workflows/deploy.yml`의 Check formatting)와 동일 기준이며, Markdown(`**/*.md`)은 Prettier 대상이 아니다.
18. 기존 코드와 충돌하거나 설계 변경이 필요한 경우 변경 이유와 영향 범위를 먼저 명확하게 설명한다.
19. 기존 정책과 다른 구현이 필요한 경우 임의로 결정하지 말고 그 사유와 대안을 제시한다.
20. Git 커밋 메시지는 **한글**로 작성한다. 제목은 한 줄로 무엇을·왜 했는지, 본문은 필요할 때만 보조 설명.

## 11. 최종 목표

Routine Challenger는 웹과 Android에서 동일한 루틴 및 성장 규칙을 제공하는 완성도 높은 개인 프로젝트다.

단순히 기능이 동작하는 수준을 넘어 다음 역량을 보여주는 것을 목표로 한다.

- React 및 Next.js 기반 웹 애플리케이션 개발
- TypeScript 기반 타입 안정성
- Redux Toolkit 상태 관리
- 모노레포 및 공통 패키지 설계
- 비즈니스 로직과 UI 분리
- IndexedDB 로컬 데이터 관리 (웹·Capacitor WebView)
- Apache ECharts 데이터 시각화
- Vitest 테스트
- GitHub Actions CI/CD
- Capacitor 기반 Android APK (WebView)

초기 목표는 완성도 높은 웹 서비스를 구현하고 무료 환경에서 안정적으로 배포하는 것이다.

# React Native(Expo) 하이브리드 앱 가이드

> **현재: Phase 7 보류** — 웹만 `pnpm dev`로 개발합니다. Expo는 필요할 때만 `pnpm dev:android`로 별도 실행하세요.

Routine Challenger의 모바일 앱은 **Android Studio 네이티브 프로젝트가 아니라**  
`apps/android`의 **React Native + Expo** 앱입니다.

| 구분     | 이 프로젝트                                                           |
| -------- | --------------------------------------------------------------------- |
| 스택     | **React Native**, **Expo 58** (Play Store Expo Go와 동일), TypeScript |
| 1단계 UI | RN `WebAppShell` + `react-native-webview` (웹 앱 표시)                |
| 서버     | 없음 (로컬·WebView IndexedDB)                                         |

**Android Studio는 필수가 아닙니다.**  
폰에 **Expo Go**만 설치하고, 배포된 **HTTPS 웹 URL**을 WebView에 넣는 방식이 기본 흐름입니다.

---

## 준비된 것

| 경로                      | 내용                                |
| ------------------------- | ----------------------------------- |
| `apps/android`            | Expo + RN, `App.tsx`, `WebAppShell` |
| `packages/storage/sqlite` | 2단계용 SQLite 스텁                 |
| `packages/core`, `types`  | 웹과 공유 비즈니스 로직             |

## 하이브리드란?

1. **지금(1단계)**: RN 앱 껍데기 → WebView에 **웹앱 전체** 로드
2. **나중(2단계)**: RN 화면 + SQLite, 차트만 WebView 등

---

## 권장: React Native + Expo Go (Android Studio 없음)

### 사전 준비

1. PC: Node.js, pnpm (이미 웹 개발 환경)
2. **Android 폰**: [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent) 설치
3. PC와 폰이 **같은 Wi‑Fi** (QR 로 Metro 연결)
4. **GitHub Pages 등 HTTPS**에 올라간 웹 앱 URL (로컬 `http://`는 Expo Go WebView에서 막히는 경우가 많음)

### 1) 설치

```powershell
cd C:\Users\kbhj0\OneDrive\Desktop\routine-calendar
pnpm install
```

### 2) 웹 URL

```powershell
copy apps\android\.env.example apps\android\.env
```

`.env` 예 (끝에 `/` 없이):

```env
EXPO_PUBLIC_WEB_APP_URL=https://YOUR_USER.github.io/routine-challenger
```

### 3) RN 개발 서버 실행

```powershell
pnpm dev:android
```

`pnpm dev`는 **웹(Next)만** 띄웁니다. 예전처럼 `turbo run dev`가 Expo까지 같이 켜지 않습니다.

터미널에 **QR 코드**가 뜨면 Expo Go로 스캔합니다.  
앱이 열리면 WebView에 위 URL의 웹이 표시됩니다.

> Metro는 JS 번들만 제공합니다. **실제 기능·데이터는 WebView 안 웹앱**이 담당합니다.

### 4) 확인

- 홈, 루틴 체크, 날짜, 통계가 웹과 동일하게 동작하는지
- 앱 재실행 후 WebView 안 데이터(IndexedDB) 유지 여부

---

## 로컬 웹(`pnpm dev`)으로 RN에서 보고 싶을 때

Expo Go + `http://LAN_IP:3000` 조합은 기기·버전에 따라 불안정할 수 있습니다.  
**우선 GitHub Pages(HTTPS)로 배포 URL을 쓰는 것을 권장**합니다.

로컬을 꼭 쓸 경우:

```powershell
# 터미널 1
pnpm dev
```

`.env`:

```env
EXPO_PUBLIC_WEB_APP_URL=http://192.168.x.x:3000
```

PC LAN IP는 `ipconfig`로 확인하고, Next가 외부 접속을 받도록 `next dev -H 0.0.0.0` 설정이 필요할 수 있습니다(웹 `package.json` dev 스크립트).

---

## 선택: 로컬 APK / 에뮬레이터 (Android Studio + Gradle)

**React Native 경로를 바꾸는 것이 아니라**, 같은 `apps/android` 프로젝트를 **네이티브 빌드**하는 추가 단계입니다.  
Expo Go만으로 충분하면 **설치하지 않아도 됩니다** (`AGENTS.md`).

필요할 때만:

1. Android Studio (SDK), JDK 17
2. `cd apps/android` → `pnpm android` (`expo run:android`)
3. 릴리스 APK: `npx expo run:android --variant release`  
   출력: `android/app/build/outputs/apk/` (유료 빌드 서비스·Play 스토어 배포 없음)

에뮬레이터에서 로컬 웹 테스트: `http://10.0.2.2:3000`

---

## 이후 로드맵 (RN 2단계)

- `expo-notifications` — 백그라운드 리마인더
- `packages/storage/src/sqlite` + Redux store
- RN 컴포넌트로 화면 이전 (웹 SCSS/Next UI는 그대로 두지 않음)

---

## 문제 해결

| 증상                                       | 조치                                                                                                                                                                         |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **파란 화면 / SDK mismatch**               | Play Store에서 **Expo Go 최신 업데이트** · 프로젝트는 **Expo 58** (`apps/android`). 업데이트 후 `pnpm install` → `pnpm dev:android` **캐시 삭제**: `pnpm exec expo start -c` |
| **DevTools 500 + MIME `application/json`** | Metro 번들 실패. 루트 `pnpm install` 후 `pnpm start:clear` (apps/android). pnpm 모노레포는 루트 `.npmrc`의 `public-hoist-pattern` 필요 — 저장소에 이미 포함됨                |
| 흰 화면                                    | `EXPO_PUBLIC_WEB_APP_URL` 확인, **HTTPS** 권장                                                                                                                               |
| Expo Go 연결 실패                          | 같은 Wi‑Fi, 방화벽, `pnpm dev:android` 재시작                                                                                                                                |
| 웹만 되고 앱만 안 됨                       | Metro 로그·WebView HTTP 오류(HTTPS로 전환)                                                                                                                                   |

## 모노레포

- Metro: `apps/android/metro.config.js` → `packages/*` watch
- 앱에서 `@routine-challenger/ui`(SCSS), Next 코드 import 금지
- React **웹 19 / RN 19.3** (Expo 58) — 공유는 `core`·`types` 위주

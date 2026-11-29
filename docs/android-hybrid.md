# Android 하이브리드 앱 가이드

Routine Challenger Android는 **1단계 하이브리드(WebView)** → **2단계 네이티브 UI + SQLite** 순으로 확장합니다.  
서버 연동·계정 동기화는 포함하지 않습니다.

## 준비된 것

| 경로 | 내용 |
|------|------|
| `apps/android` | Expo 52 + React Native, `WebAppShell`(WebView) |
| `packages/storage/sqlite` | SQLite 저장소 스텁 (7b에서 구현) |
| `packages/core`, `types` | 웹과 동일 비즈니스 규칙 재사용 |

## 하이브리드란?

- **지금(1단계)**: 네이티브 **껍데기** 안에 **웹 앱 전체**를 `react-native-webview`로 표시합니다.
- 데이터·루틴·EXP는 웹과 동일하게 **브라우저 저장소(IndexedDB)** 를 씁니다(WebView 내부).
- **나중(2단계)**: 화면은 RN으로 직접 그리고, 저장은 `packages/storage/sqlite`, 차트만 WebView(ECharts) 등으로 나눕니다.

## 사전 요구사항 (Windows)

웹 개발이 끝난 뒤 Android를 시작할 때만 설치합니다 (`AGENTS.md`).

1. **Android Studio** (SDK, Platform Tools, Emulator)
2. **JDK 17** (Android Studio 번들 또는 별도 설치)
3. 환경 변수: `ANDROID_HOME`, PATH에 `platform-tools`
4. (선택) USB 디버깅 가능한 실제 기기

Expo Go만으로는 **로컬 IP/WebView + IndexedDB** 테스트가 제한될 수 있어, APK/개발 빌드(`expo run:android`)를 권장합니다.

## 1. 의존성 설치

저장소 루트에서:

```powershell
cd C:\Users\kbhj0\OneDrive\Desktop\routine-calendar
pnpm install
```

## 2. 웹 URL 설정

`apps/android/.env.example`을 복사해 `apps/android/.env` 생성:

```env
EXPO_PUBLIC_WEB_APP_URL=https://YOUR_USER.github.io/routine-challenger
```

로컬 개발 시:

| 환경 | URL |
|------|-----|
| 안드로이드 **에뮬레이터** + PC에서 `pnpm dev` (웹) | `http://10.0.2.2:3000` |
| **실기기** + PC와 같은 Wi‑Fi | `http://PC의_LAN_IP:3000` |

Next dev 서버는 루트에서 `pnpm dev`로 띄웁니다. `next dev`는 기본적으로 `0.0.0.0`이 아니면 LAN에서 접속이 안 될 수 있으므로, 실기기 테스트 시 웹 `package.json`의 dev를 `next dev -H 0.0.0.0`으로 바꾸거나 GitHub Pages 빌드 URL을 쓰는 편이 낫습니다.

## 3. 앱 실행

```powershell
# 터미널 1 — 웹 (로컬 URL 쓸 때)
pnpm dev

# 터미널 2 — Expo
pnpm dev:android
```

또는:

```powershell
cd apps/android
pnpm dev
```

- 터미널에서 `a` → Android 에뮬레이터
- QR 코드 → Expo Go (배포 HTTPS URL일 때만 간단)

**개발 빌드(APK on device/emulator):**

```powershell
cd apps/android
pnpm android
```

최초 1회는 `expo prebuild`가 필요할 수 있습니다(`expo run:android`가 처리).

## 4. 동작 확인

1. WebView에 웹 홈이 뜨는지
2. 루틴 체크, 날짜 변경, 통계 등 웹과 동일하게 동작하는지
3. 앱을 껐다 켜도 WebView 안 데이터가 유지되는지 (IndexedDB)

## 5. 로컬 APK (무료, AGENTS 정책)

```powershell
cd apps/android
npx expo run:android --variant release
```

생성된 APK는 `android/app/build/outputs/apk/` 아래를 확인합니다. Play 스토어·유료 빌드 서비스는 사용하지 않습니다.

## 6. 이후 로드맵 (2단계)

- `expo-notifications`로 **백그라운드 리마인더** (웹은 포그라운드 한계)
- `packages/storage/src/sqlite`에 Repository 구현 + `@routine-challenger/store` 연결
- RN 화면으로 루틴 목록·체크 UI 이전, 통계 차트만 WebView

## 문제 해결

- **흰 화면**: `EXPO_PUBLIC_WEB_APP_URL` 오타, HTTP 차단(일부 기기는 HTTPS만), PC 방화벽
- **10.0.2.2 안 됨**: 에뮬레이터인지 확인 (실기기면 LAN IP)
- **IndexedDB 초기화**: WebView 데이터 삭제 시 웹과 동일하게 초기화됨 → JSON 백업 사용

## 모노레포 참고

- Metro: `apps/android/metro.config.js`가 `packages/*` watch
- 웹 전용 패키지(`@routine-challenger/ui` SCSS, Next)는 앱에서 import하지 않습니다
- React 버전: **웹 19 / 앱 18** (Expo 52). 공유 로직은 `core`·`types` 중심으로 맞춥니다.
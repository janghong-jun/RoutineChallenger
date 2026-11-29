# Capacitor Android 앱 (배포 URL WebView)

앱은 **GitHub Pages에 올라간 웹**을 그대로 띄웁니다.  
웹을 고치고 push·배포만 하면 **앱은 재설치 없이** 다음 실행 때 같은 URL의 최신 내용을 봅니다.  
데이터는 브라우저와 같이 **해당 출처의 IndexedDB**에 쌓입니다.

Expo WebView(`apps/android`)와 같은 생각이고, 껍데기만 Capacitor + Android Studio/APK용입니다.

| 구분     | 경로                                                                             |
| -------- | -------------------------------------------------------------------------------- |
| 배포 URL | 기본 `https://janghong-jun.github.io/RoutineChallenger` (`CAPACITOR_SERVER_URL`) |
| 설정     | `apps/capacitor/capacitor.config.ts`, `apps/capacitor/.env`                      |
| Android  | `apps/capacitor/android/`                                                        |

## 1. URL 지정 (한 번)

```powershell
cd C:\Users\kbhj0\OneDrive\Desktop\routine-calendar\apps\capacitor
copy .env.example .env
# 다른 주소 쓰려면 .env 의 CAPACITOR_SERVER_URL 만 수정
```

`.env`가 없으면 위 GitHub Pages 주소가 그대로 쓰입니다 (Pages `basePath` `/RoutineChallenger` 와 맞춤).

## 2. Android Studio (처음 한 번)

1. [Android Studio](https://developer.android.com/studio) 설치 → SDK · Platform-Tools
2. (선택) 에뮬레이터 또는 USB 디버깅 폰

`ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`, PATH에 `platform-tools`.

## 3. 동기화 & 실행

```powershell
cd C:\Users\kbhj0\OneDrive\Desktop\routine-calendar
pnpm install
pnpm mobile:sync
pnpm mobile:android
```

Android Studio에서 **Run(▶)**.  
**웹 빌드(`build:mobile`)는 필요 없습니다** — 배포 URL만 열면 됩니다.

CLI:

```powershell
pnpm mobile:run
```

## 4. 로컬 dev URL (임시)

`.env` 예:

```env
CAPACITOR_SERVER_URL=http://10.0.2.2:3000
```

PC에서 `pnpm dev` 실행 후 `pnpm mobile:sync` → 앱 재실행.  
`http://` 이면 `cleartext`가 자동으로 켜집니다.

## 5. APK (로컬)

Android Studio **Build → Build APK(s)** 또는 `apps\capacitor\android`에서 `.\gradlew assembleDebug`.

## 6. (선택) 앱 안에 HTML 번들

오프라인·번들 모드만 쓸 때:

```powershell
pnpm build:mobile
```

`CAPACITOR=true` 웹 export를 `webDir`에 넣는 방식입니다. **배포 URL을 쓰는 경우는 생략**하세요.

## 문제 해결

| 증상      | 조치                                                    |
| --------- | ------------------------------------------------------- |
| 하얀 화면 | Pages URL·인터넷 확인, `.env` URL 끝 슬래시 있어도 무관 |
| 주소 변경 | `.env` 수정 후 `pnpm mobile:sync`                       |
| Gradle    | Android Studio에서 SDK 동기화                           |

CI·Pages는 웹 전용. Capacitor APK는 로컬 빌드만 (무료 원칙).

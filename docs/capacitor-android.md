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

## 배포 버전 vs 개발 버전 (헷갈리기 쉬운 부분)

|                            | **배포 앱 (기본)**                                                   | **개발 앱**                                  |
| -------------------------- | -------------------------------------------------------------------- | -------------------------------------------- |
| WebView가 여는 UI          | GitHub Pages **최신 main 배포분**                                    | PC `pnpm dev` 주소 (`apps/capacitor/.env`)   |
| 변경 반영                  | `main` push → CI 배포 후 **앱만 재실행** (APK 재설치 불필요)         | `pnpm mobile:sync` 후 APK 재설치 또는 재실행 |
| 아이콘·스플래시·상태표시줄 | **APK(네이티브)** 에만 있음 → `node scripts/build-apk.mjs`           | 동일                                         |
| IndexedDB 데이터           | `github.io` 출처 (PC Chrome과 **별도**)                              | dev URL 출처 (또 별도)                       |
| JSON 내보내기              | 배포된 웹에 내보내기 수정이 있어야 함. 앱에서는 **공유 시트**로 저장 | 로컬 웹이면 PC와 동일 동작                   |

로컬에서 웹만 고쳤는데 앱이 예전 화면이면 **Pages가 아직 옛날 JS**를 쓰는 것입니다.  
개발 중 빠르게 보려면 `.env`에 `CAPACITOR_SERVER_URL=http://10.0.2.2:3000`(에뮬레이터) 등을 넣고 `pnpm mobile:sync` → APK 재빌드.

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
3. **프로젝트는 반드시** `apps/capacitor/android` 만 Open (루트 `routine-calendar` ❌ — node_modules 색인·Gradle 실패)

### Gradle JDK (필수)

Studio 기본 JDK가 **25**이면 Gradle이 바로 끊기고, 하단 진행 바가 **잠깐 떴다 사라지기**를 반복할 수 있습니다.  
**JDK 21**로 맞춥니다 (Capacitor 7 / AGP 8.7).

1. **File → Settings** (mac: Preferences)
2. **Build, Execution, Deployment → Build Tools → Gradle**
3. **Gradle JDK** 가 **안 보이면** (General만 보일 때): Settings 검색창에 `Gradle JVM` 또는 `JDK` 입력  
   또는 `C:\Users\<사용자>\.gradle\gradle.properties` 에  
   `org.gradle.java.home=C\:\\Program Files\\Microsoft\\jdk-21.0.13.103-hotspot` (JDK 21 설치 경로)
4. **OK** → 우측 **Gradle Sync(코끼리)** 재실행

첫 Sync는 Gradle·의존성 받느라 **수 분** 걸릴 수 있습니다.

`local.properties`의 `sdk.dir`은 Studio가 자동 생성합니다. 없으면  
`sdk.dir=C\:\\Users\\<사용자>\\AppData\\Local\\Android\\Sdk`

`ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`, PATH에 `platform-tools` (CLI `adb`용).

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

Android Studio **Build → Build APK(s)** 또는 저장소 **루트**에서 아래 **한 줄** (PowerShell 실행 정책 때문에 `pnpm`이 막혀도 됨):

저장소 **루트**(`routine-calendar`)에서만:

```text
node scripts/build-apk.mjs
```

또는 루트의 `build-apk.cmd` 더블클릭 / 실행.  
`apps\capacitor\android`에 있을 때는 `build-apk.cmd` (그 폴더에도 있음) — **`node scripts/build-apk.mjs`는 루트가 아니면 실패**합니다.

(`pnpm`도 되는 환경이면 `pnpm mobile:apk` 동일.)

PowerShell에서 `pnpm`이 “스크립트를 실행할 수 없습니다”로 막히면: 터미널을 **명령 프롬프트(CMD)** 로 바꾸거나, 한 번만  
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` 후 `pnpm` 사용.

수동으로 할 때: **PowerShell**은 `$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot"` / **CMD**는 `set "JAVA_HOME=C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot"` 후 `apps\capacitor\android`에서 `gradlew.bat assembleDebug`.

## 6. (선택) 앱 안에 HTML 번들

오프라인·번들 모드만 쓸 때:

```powershell
pnpm build:mobile
```

`CAPACITOR=true` 웹 export를 `webDir`에 넣는 방식입니다. **배포 URL을 쓰는 경우는 생략**하세요.

## 문제 해결

| 증상                      | 조치                                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 상·하단 시스템 바와 겹침  | ① APK 재빌드(`setDecorFitsSystemWindows`·내비 바) ② Pages safe-area **배포**                               |
| 내보내기 했는데 파일 없음 | WebView는 `download` 미지원. 배포 웹의 **공유 시트 저장** 사용. 네이티브 플러그인은 APK `cap sync` 후 필요 |
| 하얀 화면                 | Pages URL·인터넷 확인, `.env` URL 끝 슬래시 있어도 무관                                                    |
| 주소 변경                 | `.env` 수정 후 `pnpm mobile:sync`                                                                          |
| Gradle                    | Android Studio에서 SDK 동기화                                                                              |

CI·Pages는 웹 전용. Capacitor APK는 로컬 빌드만 (무료 원칙).

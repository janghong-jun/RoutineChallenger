# Capacitor Android 앱 (배포 URL WebView)

앱은 **GitHub Pages에 올라간 웹**을 그대로 띄웁니다.  
웹을 고치고 push·배포만 하면 **앱은 재설치 없이** 다음 실행 때 같은 URL의 최신 내용을 봅니다.  
데이터는 브라우저와 같이 **해당 출처의 IndexedDB**에 쌓입니다.

네이티브 껍데기는 **Capacitor + Android Studio**로 로컬 APK 빌드합니다.

| 구분     | 경로                                                                             |
| -------- | -------------------------------------------------------------------------------- |
| 배포 URL | 기본 `https://janghong-jun.github.io/RoutineChallenger` (`CAPACITOR_SERVER_URL`) |
| 설정     | `apps/capacitor/capacitor.config.ts`, `apps/capacitor/.env`                      |
| Android  | `apps/capacitor/android/`                                                        |

## 배포 버전 vs 개발 버전 (헷갈리기 쉬운 부분)

|                                        | **배포 앱 (기본)**                                                        | **개발 앱**                                  |
| -------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------- |
| WebView가 여는 UI                      | GitHub Pages **최신 main 배포분**                                         | PC `pnpm dev` 주소 (`apps/capacitor/.env`)   |
| 변경 반영                              | `main` push → CI 배포 후 **앱만 재실행** (APK 재설치 불필요)              | `pnpm mobile:sync` 후 APK 재설치 또는 재실행 |
| 아이콘·스플래시·상태표시줄·내비바 영역 | **APK(네이티브)** 에만 있음 → `gradlew assembleDebug` / `assembleRelease` | 동일                                         |
| IndexedDB 데이터                       | `github.io` 출처 (PC Chrome과 **별도**)                                   | dev URL 출처 (또 별도)                       |
| JSON 내보내기                          | 배포된 웹에 내보내기 수정이 있어야 함. 앱에서는 **공유 시트**로 저장      | 로컬 웹이면 PC와 동일 동작                   |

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

## 앱 뒤로가기

뒤로가기는 **네이티브(`MainActivity`의 `OnBackPressedCallback`)** 에서 처리합니다.

1. 뒤로가기를 누르면 하단에 **"뒤로가기를 한 번 더 누르면 종료됩니다."** 안내를 2초간 표시
2. 안내가 떠 있는 동안 한 번 더 누르면 앱 종료

- 안내 문구·표시 시간·위치는 `MainActivity.java`의 `handleOnBackPressed`에서 수정합니다.
- 수정 후에는 **APK 재빌드**가 필요하고, Pages 배포는 영향이 없습니다.
- 웹의 `@capacitor/app` `backButton` 리스너는 사용하지 않습니다.

## 로컬 알림

- Capacitor 7 호환 `@capacitor/local-notifications` 7.0.7을 사용합니다. 이는 서버/FCM 푸시가 아니라 기기에 예약하는 로컬 알림입니다.
- 앱 데이터 초기화와 권한 확인 후 첫 실행에서 알림 안내를 한 번 표시합니다. 허용하지 않아도 루틴 기능은 그대로 쓸 수 있으며, 이후 Android 앱 헤더의 종 아이콘에서 설정을 다시 열 수 있습니다. 알림 설정 버튼은 네이티브 앱에서만 노출됩니다.
- 자동 알림은 사용자가 켠 경우에만 동작합니다. 기본 시각은 매일 21:00이며, 설정에서 시·분 선택 메뉴로 여러 시각을 추가·수정·삭제할 수 있습니다. 시각과 사용 여부는 앱의 localStorage에 보존하며, 기존 단일 시각 설정도 자동으로 이어받습니다.
- 앱이 현재 날짜의 미완료 루틴을 확인해 선택한 시각에 반복 알림을 예약합니다. 알림 권한이 없거나 자동 알림이 꺼져 있거나 미완료 루틴이 없으면 예약하지 않습니다. 앱에서 루틴 상태가 바뀌거나 다시 활성화될 때 예약을 다시 계산합니다. Android 예약은 앱 프로세스와 분리되어 앱 재실행 후에도 유지되며, 기기 재부팅 뒤 예약 복구를 위해 `RECEIVE_BOOT_COMPLETED` 권한을 선언합니다.
- Android 13 이상은 `POST_NOTIFICATIONS` 권한이 필요합니다. Android 12 이상에서 정확한 시각을 보장하려면 정확한 알람 접근이 필요하며, 권한이 없어도 플러그인은 가능한 비정확 알람으로 예약합니다. 알림 권한과 정확한 알람 권한은 별도로 표시하고, 설정 화면에서 각각 다시 열 수 있습니다.
- 알림을 탭하면 Android의 `MainActivity`가 앱을 열거나 앞에 표시하고, Capacitor 알림 탭 이벤트가 웹 앱으로 전달됩니다. 웹 앱은 이벤트를 받은 뒤 IndexedDB 초기화가 끝날 때까지 처리를 보류하고, 준비되면 오늘 날짜로 이동합니다. 이전에는 `window.focus()`와 `main-content.focus()`를 호출해 포커스가 본문으로 튀는 문제가 있어 제거했습니다. 현재 알림 탭은 앱 화면을 열되 DOM 포커스를 강제로 옮기지 않습니다.
- 테스트 알림은 앱 헤더의 종 아이콘 → `푸시 알림 테스트` 버튼을 누르면 5초 뒤 한 번 표시됩니다. 버튼 이름과 달리 이 역시 서버 푸시가 아닌 로컬 알림이며, 알림 권한이 허용되어야 사용할 수 있습니다. 테스트 전용 ID를 자동 루틴 알림 ID와 분리하므로 기존 루틴 완료 상태나 자동 예약을 변경하지 않습니다.
- WebView의 첫 로딩은 최대 12초 후 스플래시를 해제하며, 메인 프레임 로딩 실패와 HTTP 오류는 `RoutineChallenger` 태그로 기록합니다. 확인 예: `adb logcat -s RoutineChallenger`.

### 기기 테스트

1. `pnpm build:mobile`로 정적 웹 파일과 Capacitor 플러그인을 동기화한 뒤 debug APK를 빌드·설치합니다. 배포 URL을 쓰는 APK는 웹 배포가 완료된 후 테스트합니다.
2. 앱 최초 실행에서 알림 권한을 허용하고, 종 아이콘에서 자동 알림을 켭니다. `시간 추가`로 알림 시각을 더 등록할 수 있으며, 테스트 시각은 현재 시각에서 1~2분 뒤로 설정합니다.
3. 미완료 루틴이 있을 때 예약되고, 전부 완료했을 때 취소되는지 확인합니다. Android 알림 설정에서 앱 알림 및 정확한 알람 접근 상태를 각각 확인합니다.
4. `푸시 알림 테스트`로 앱 실행 중·백그라운드·최근 앱 화면에서 앱을 닫은 상태의 알림 표시와 탭 복귀를 시험합니다. 알림을 탭한 뒤 초기 데이터가 로드되면 오늘 화면으로 이동하고, 본문 포커스가 강제로 이동하지 않는지 확인합니다.

최근 앱 화면에서 밀어 종료한 경우와 Android 설정의 **강제 종료(Force stop)** 는 다릅니다. Android는 사용자가 명시적으로 강제 종료한 앱의 알람·백그라운드 실행을 제한하므로, 강제 종료 상태에서 알림 수신을 보장할 수 없습니다. 강제 종료 후 앱을 직접 한 번 실행하면 이후 예약을 다시 설정할 수 있습니다. 실기기/OS 버전별 권한 프롬프트, 정확한 알람 전달 시각, 프로세스 종료 후 복귀는 APK 빌드만으로 검증되지 않으며 실제 Android 기기에서 확인해야 합니다.

### 앱 실행·알림 탭 문제 확인

- 알림을 눌렀는데 화면이 비어 있거나 WebView가 계속 스플래시에 머무르면 네트워크와 `CAPACITOR_SERVER_URL`의 Pages URL을 확인하고 `adb logcat -s RoutineChallenger`에서 메인 프레임 로딩 오류를 확인합니다. 스플래시는 최소 3초 표시되며 WebView 로딩이 끝나지 않으면 최대 12초 뒤 해제됩니다.
- 알림 탭 직후 날짜가 이전 선택에 머물면, IndexedDB 초기화 후 알림 탭 이벤트가 처리되어 오늘 날짜로 이동하는지 확인합니다. 앱을 강제 종료한 상태에서의 알림 전달·복귀는 Android가 제한할 수 있으므로, 최근 앱에서 닫은 경우와 설정의 강제 종료를 구분해 테스트합니다.
- 앱이 열리면서 본문으로 스크롤되거나 키보드 포커스가 튀는 현상은 알림 처리 뒤 DOM 포커스를 강제로 지정하던 동작을 제거해 수정했습니다. 앱은 오늘 화면으로 이동하지만 `main-content`에 포커스를 강제로 주지 않습니다.

## 시스템 영역 (safe-area)

- `MainActivity`는 상태바·내비게이션 바를 투명하게 두고, `WindowInsetsCompat`의 시스템 바·디스플레이 컷아웃 인셋을 CSS 픽셀로 변환해 웹에 전달합니다.
- `--rc-inset-top`, `--rc-inset-left`, `--rc-inset-right`는 웹 레이아웃의 상단·좌우 안전 여백에 사용합니다. 웹 일반 UI에서 하단 인셋을 추가 보정하지 않습니다.
- 하단 내비게이션 바와 키보드 영역은 네이티브가 처리합니다. 내비게이션 모드, 탭 가능한 영역, 키보드 높이도 각각 전달하므로 하단 여백을 CSS에서 중복 적용하지 마세요.
- `MainActivity` 또는 네이티브 시스템 영역 동작을 변경하면 **APK 재빌드**가 필요합니다. 웹의 상단·좌우 레이아웃 변경은 Pages 배포로 반영됩니다.

## 4. 로컬 dev URL (임시)

`.env` 예:

```env
CAPACITOR_SERVER_URL=http://10.0.2.2:3000
```

PC에서 `pnpm dev` 실행 후 `pnpm mobile:sync` → 앱 재실행.  
`http://` 이면 `cleartext`가 자동으로 켜집니다.

## 5. APK (로컬)

**기본:** `apps/capacitor/android` 에서 **Gradle Wrapper** (JDK **21** 권장).

```text
cd apps\capacitor\android
gradlew.bat assembleDebug
gradlew.bat assembleRelease
```

| 결과              | 경로                                                     |
| ----------------- | -------------------------------------------------------- |
| Debug             | `app\build\outputs\apk\debug\app-debug.apk`              |
| Release (서명 전) | `app\build\outputs\apk\release\app-release-unsigned.apk` |

**CMD 단축** (JAVA_HOME 자동 시도 포함):

| 실행 파일                                     | 동작              |
| --------------------------------------------- | ----------------- |
| 루트 `build-apk.cmd`                          | `assembleDebug`   |
| 루트 `build-apk-release.cmd`                  | `assembleRelease` |
| `apps\capacitor\android\assemble-debug.cmd`   | `assembleDebug`   |
| `apps\capacitor\android\assemble-release.cmd` | `assembleRelease` |

**Android Studio:** `apps/capacitor/android` 열기 → **Build → Build APK(s)** 또는 **Build → Generate Signed Bundle / APK** (Release 서명 시).

**pnpm** (Windows, Gradle과 동일):

```text
pnpm mobile:apk:debug
pnpm mobile:apk:release
```

**보조 (Node):** `cap sync`까지 한 번에 — 저장소 **루트**에서만:

```text
node scripts/build-apk.mjs
node scripts/build-apk.mjs release
```

(`pnpm mobile:apk` = 위 debug 보조 스크립트와 동일.)

PowerShell에서 `pnpm`이 막히면 **CMD** 또는 `assemble-*.cmd` 더블클릭.  
`JAVA_HOME`이 없으면: `set "JAVA_HOME=C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot"` (경로는 설치에 맞게).

## 6. (선택) 앱 안에 HTML 번들

오프라인·번들 모드만 쓸 때:

```powershell
pnpm build:mobile
```

`CAPACITOR=true` 웹 export를 `webDir`에 넣는 방식입니다. **배포 URL을 쓰는 경우는 생략**하세요.

## 문제 해결

| 증상                                                                                      | 조치                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 상·하단 시스템 바와 겹침, 하단이 뚫림 (내비 3버튼·제스처, 노치)                           | 하단은 **`MainActivity`(네이티브)가 처리**하고 웹에는 하단 인셋 `0`을 전달합니다. 웹 CSS에서 하단 인셋 보정을 추가하지 마세요(이중 적용). 내비바 색은 `res/values/colors.xml`의 `nav_bar_bg`. 시도했지만 안 된 방법: 웹 `--rc-inset-bottom` 처리, `html`/`body` 배경색, `windowBackground`만 지정. 수정 후 **APK 재빌드**만 필요(Pages 배포 영향 없음) |
| 내보내기 했는데 파일 없음                                                                 | WebView는 `download` 미지원. 배포 웹의 **공유 시트 저장** 사용. 네이티브 플러그인은 APK `cap sync` 후 필요                                                                                                                                                                                                                                             |
| 하얀 화면                                                                                 | Pages URL·인터넷 확인, `.env` URL 끝 슬래시 있어도 무관                                                                                                                                                                                                                                                                                                |
| 주소 변경                                                                                 | `.env` 수정 후 `pnpm mobile:sync`                                                                                                                                                                                                                                                                                                                      |
| 스플래시가 미리보기와 다름 (링·로고 겹침)                                                 | API 31+는 `splash_screen` 배경만 + 중앙 AVD + 하단 `branding` — 배경 layer-list에 로고·장식 넣으면 **이중 표시**됨. `splash-preview.html`과 동일 구성.                                                                                                                                                                                                 |
| Gradle                                                                                    | Android Studio에서 SDK 동기화                                                                                                                                                                                                                                                                                                                          |
| `mergeReleaseResources` / `merger.xml` 쓰기 실패 (한글: **다른 프로세스가 파일 사용 중**) | ① **Android Studio 종료** ② `gradlew --stop` ③ `app\build` 폴더 삭제 ④ **OneDrive** 해당 폴더 동기화 일시 중지(프로젝트가 `OneDrive\Desktop`에 있음) ⑤ `gradlew assembleRelease` **한 번만** 재실행. Studio와 CLI를 **동시에** 돌리지 않음.                                                                                                            |

CI·Pages는 웹 전용. Capacitor APK는 로컬 빌드만 (무료 원칙)
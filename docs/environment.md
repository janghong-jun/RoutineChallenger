# 환경 변수 — 어떤 파일이 어디에 쓰이나

Git에는 **`.env.example`만** 올라가고, 실제 키는 **PC마다** `.env.local` / `.env`로 따로 둡니다.  
**같은 변수 이름이라도 앱마다 읽는 경로가 다릅니다.**

## 한눈에 보기

| 무엇을 할 때 | 읽는 설정 | Supabase 변수 이름 |
|--------------|-----------|-------------------|
| `pnpm dev` → **메인 웹** (localhost:3000) | **`apps/web/.env.local`** | `NEXT_PUBLIC_SUPABASE_*` |
| **GitHub Pages** 배포본 | **GitHub Actions Secrets** (PC env 아님) | `NEXT_PUBLIC_SUPABASE_*` |
| `pnpm dev` in **apps/auth** (Vite 데모) | **`apps/auth/.env.local`** | `VITE_SUPABASE_*` (이름 다름) |
| `pnpm holidays:sync` | **루트 `.env.local`** | `KASI_SERVICE_KEY` |
| `pnpm mobile:sync` / Capacitor | **`apps/capacitor/.env`** (없으면 ts 기본값) | `CAPACITOR_SERVER_URL` (Supabase 아님) |
| `pnpm --filter web build` (로컬) | **`apps/web/.env.local`** + 셸 env | `NEXT_PUBLIC_*`, `GITHUB_PAGES`는 CI만 |
| APK WebView (Pages URL 모드) | **빌드 시점 번들이 아니라 원격 URL** | Pages 빌드에 박힌 Secrets 결과 |

```text
루트 .env.local          → 공휴일 스크립트만 (웹 로그인 X)
apps/web/.env.local      → Next.js 메인 앱 (pnpm dev / 로컬 build)
apps/auth/.env.local     → Vite 인증 데모만
apps/capacitor/.env      → WebView가 열 URL (sync 시 android에 복사)

GitHub Secrets           → main push 시 Pages 빌드에만 주입
```

## 자주 하는 실수

1. **루트에만** `NEXT_PUBLIC_SUPABASE_*`를 넣음 → **`apps/web`은 안 읽음** → 로컬에서 로그인 없음.
2. **`VITE_*`를 웹에 넣음** → Next는 **`NEXT_PUBLIC_*`만** 빌드에 인라인.
3. **로컬 `.env.local`만 있고 GitHub Secrets 없음** → Pages에는 로그인 없음 (의도된 폴백).
4. **Secrets만 있고 로컬 `apps/web/.env.local` 없음** → Pages·앱(WebView)은 로그인 가능, **PC `pnpm dev`만** 로그인 없음.

## 파일별 상세

### `apps/web/.env.local`

- **대상:** Routine Challenger **본 서비스** (`apps/web`, `pnpm dev`, 로컬 `pnpm --filter web build`).
- Next.js 규칙: 이 패키지 **루트**의 `.env.local`만 자동 로드. 모노레포 **저장소 루트**는 로드하지 않음.
- 예시: `apps/web/.env.example` 복사.

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

- 없으면: `isSupabaseConfigured()` false → 로그인 없이 IndexedDB만.

### 루트 `.env.local`

- **대상:** `pnpm holidays:sync` (`--env-file=.env.local`).
- 예시: 루트 `.env.example` → `KASI_SERVICE_KEY`.
- **웹 Supabase와 무관.**

### `apps/auth/.env.local`

- **대상:** `apps/auth` Vite 앱 (인증만 따로 실험).
- 변수: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_MAIN_APP_URL`.
- **메인 웹·Pages·APK와 공유하지 않음.**

### `apps/capacitor/.env`

- **대상:** `capacitor.config.ts` → `pnpm mobile:sync` 때 `android/.../capacitor.config.json`의 `server.url`.
- 변수: `CAPACITOR_SERVER_URL` (기본 GitHub Pages).
- `.env` 없어도 코드 기본 URL 사용. 파일 없어서 sync가 꼬인 PC가 있으면 `.env.example` 복사 권장.

### GitHub Actions (Repository Secrets)

- **대상:** `.github/workflows/deploy.yml`의 **Build web app** 단계만.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- 빌드 시 번들에 박힘 → **정적 Pages**에서만 사용. PC `.env.local`은 배포에 안 실림.

### 빌드 전용 (파일 아님)

| 변수 | 어디서 |
|------|--------|
| `GITHUB_PAGES=true` | CI deploy 빌드 → `basePath` `/RoutineChallenger` |
| `CAPACITOR=true` | `pnpm build:capacitor` → basePath 없이 정적 export (로컬 번들용) |

## 새 PC 체크리스트

```powershell
Copy-Item apps\web\.env.example apps\web\.env.local
# Supabase 값 입력 → pnpm dev 에서 로그인 확인

# (선택) 공휴일 sync
Copy-Item .env.example .env.local

# (선택) auth 데모
Copy-Item apps\auth\.env.example apps\auth\.env.local

# APK 빌드 PC
Copy-Item apps\capacitor\.env.example apps\capacitor\.env
pnpm mobile:sync
```

관련: `docs/supabase-setup.md`, `docs/capacitor-android.md`.
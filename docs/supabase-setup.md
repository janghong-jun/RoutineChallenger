# Supabase 인증 · DB 연동

Routine Challenger 웹(`apps/web`)은 **환경 변수가 설정된 경우** Supabase Auth(이메일·비밀번호)와 PostgreSQL(JSON 스냅샷) 동기화를 사용합니다. 변수가 없으면 기존처럼 **로그인 없이 IndexedDB만** 사용합니다.

## 1. Supabase 프로젝트

1. [Supabase](https://supabase.com)에서 프로젝트 생성
2. **Authentication → Providers → Email** 활성화
3. **Authentication → URL Configuration**에 로컬 개발 URL 추가  
   - `http://localhost:3000/**` (또는 GitHub Pages 배포 URL)

## 2. DB 테이블 및 RLS

### 실행 방법

1. Supabase 대시보드에서 **`.env`의 URL과 같은 프로젝트`**를 선택했는지 확인합니다.  
   (예: `https://glambajsxwdwuxojqmei.supabase.co` → 그 프로젝트 이름)
2. 왼쪽 **SQL Editor** → **New query**
3. 아래 SQL **전체**를 붙여넣기 → **Run** (또는 Ctrl+Enter)
4. 하단에 **Success** / 오류 없음 확인
5. 왼쪽 **Table Editor** → `user_app_snapshots` 테이블이 보이면 완료
6. 브라우저에서 앱 **새로고침** → 루틴 변경 후 잠시 기다리면 자동 동기화됨(데이터 관리 → **지금 동기화**로 수동 확인 가능)

정책을 다시 만들 때 오류가 나지 않도록, 아래 스크립트는 **여러 번 실행해도** 됩니다.

```sql
create table if not exists public.user_app_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  snapshot jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_app_snapshots enable row level security;

drop policy if exists "snapshots_select_own" on public.user_app_snapshots;
drop policy if exists "snapshots_insert_own" on public.user_app_snapshots;
drop policy if exists "snapshots_update_own" on public.user_app_snapshots;
drop policy if exists "snapshots_delete_own" on public.user_app_snapshots;

create policy "snapshots_select_own"
  on public.user_app_snapshots
  for select
  using (auth.uid() = user_id);

create policy "snapshots_insert_own"
  on public.user_app_snapshots
  for insert
  with check (auth.uid() = user_id);

create policy "snapshots_update_own"
  on public.user_app_snapshots
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "snapshots_delete_own"
  on public.user_app_snapshots
  for delete
  using (auth.uid() = user_id);
```

### 여전히「테이블이 없습니다」가 나올 때

- SQL Editor **Run** 결과에 빨간 오류가 있었는지 확인합니다.
- `apps/web/.env.local`의 `NEXT_PUBLIC_SUPABASE_URL`이 **SQL을 실행한 그 프로젝트 URL**과 같은지 확인합니다.
- **API 키**는 Settings → API → **anon public** (`eyJ…` JWT)를 사용합니다.

## 3. 환경 변수

### 여러 PC에서 작업할 때

`.env.local` / `.env`는 **Git에 포함되지 않습니다**. 저장소를 다른 PC에서 clone하면 **예시 파일을 복사해 각자 다시 만들어야** 합니다.

| 파일 | 복사 원본 | 없을 때 로컬 `pnpm dev` |
|------|-----------|-------------------------|
| `apps/web/.env.local` | `apps/web/.env.example` | Supabase **비활성** — 로그인 화면 없이 메인만 (정상 폴백) |
| `apps/auth/.env.local` | `apps/auth/.env.example` | Vite 데모만 영향 (`VITE_*`, `NEXT_PUBLIC_*` 와 별도) |
| 루트 `.env.local` | `.env.example` | 공휴일 API 등 — **웹 로그인과 무관** |

흔한 오해: 루트에만 `.env.local`을 두고 **`apps/web/.env.local`은 비어 있는 경우** — 다른 PC에서는 로그인·클라우드가 안 켜진 것처럼 보입니다.  
로컬에서 Supabase를 쓰려면 반드시 **`apps/web/.env.local`** 에 `NEXT_PUBLIC_SUPABASE_URL`·`NEXT_PUBLIC_SUPABASE_ANON_KEY`를 넣습니다.

**배포(GitHub Pages)** 는 PC의 `.env.local`과 무관하며, **GitHub Actions Secrets**로 같은 이름을 주입합니다 (`docs/supabase-setup.md` §6).

APK를 **로컬에서 `cap sync` + 빌드**할 때는 `apps/capacitor/.env`·`pnpm mobile:sync`도 PC마다 맞춰야 합니다. Pages URL WebView를 쓰면 웹 배포본을 따르므로 로컬 웹 env 없이도 앱에서 로그인이 보일 수 있습니다 (`docs/capacitor-android.md`).

`apps/web/.env.local` (Git 제외):

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

- **Project Settings → API → anon public** (legacy **JWT**, `eyJ…`로 시작) 키를 권장합니다.
- `sb_publishable_…` 키만 넣었을 때 REST(테이블) 호출이 실패하면 anon JWT로 바꿔 보세요.
- **service_role** 키는 클라이언트에 넣지 마세요.
- GitHub Pages CI에서도 동일 이름의 **Repository secrets**를 빌드 시 주입해야 프로덕션에서 인증·동기화가 켜집니다.

## 4. IndexedDB와 클라우드

Supabase를 켠 모드에서는 **정본이 계정(`user_id`)에 묶인 클라우드 스냅샷**입니다.  
브라우저 **IndexedDB는 실행 속도·오프라인용 캐시**로만 쓰이며, 다른 계정으로 로그인하면 로컬 캐시를 비운 뒤 해당 계정 클라우드 데이터를 가져옵니다.

## 5. 동작 요약

| 시점 | 동작 |
|------|------|
| 앱 진입 | 로그인 화면( Supabase 설정 시 ) |
| 로그인 화면 | **자동 로그인** 선택 시 브라우저 재시작 후에도 세션 유지. 해제 시 현재 탭을 닫을 때까지 유지 |
| 로그인 직후 | 계정 클라우드 ↔ 로컬 캐시 동기화 (`updated_at` 기준) |
| 사용 중 | Redux 변경 후 **약 2.5초 디바운스**로 클라우드 업로드, 탭 숨김·**로그아웃** 시 즉시 업로드 |
| 데이터 관리 모달 | **비밀번호 변경**, **지금 동기화**(수동), 로그아웃 (JSON 내보내기·가져오기는 **비표시**) |
| 로그아웃 | 스냅샷 업로드 후 세션·로컬 계정 스코프 초기화 |

자동 로그인은 기본 선택 상태이며, 선택 여부는 브라우저에 저장됩니다.

`apps/auth` Vite 데모는 동일 Supabase 프로젝트로 인증만 따로 검증할 때 사용할 수 있습니다. 일상 개발은 `pnpm dev` → `apps/web` 한 곳에서 로그인·앱·DB 동기화가 이어집니다.

## 6. GitHub Pages 배포

웹은 `output: 'export'` 정적 빌드 후 **GitHub Pages**에 올립니다(`GITHUB_PAGES=true`, `basePath` `/RoutineChallenger`).

### 배포 후 동작

- 빌드 시점에 `NEXT_PUBLIC_SUPABASE_*`가 **번들에 포함**됩니다. 런타임 서버는 없습니다.
- Secrets가 **비어 있으면** 배포본도 예전처럼 **로그인 없이 IndexedDB만** 동작합니다.
- Secrets를 넣으면 배포 URL에서도 **로그인 → 클라우드 동기화**가 켜집니다.

### GitHub Actions Secrets (Repository → Settings → Secrets and variables → Actions)

| Secret | 값 |
|--------|-----|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public (JWT) |

`main` push 시 `.github/workflows/deploy.yml`의 **Build web app** 단계에서 위 값이 주입됩니다.

### Supabase Auth URL (프로덕션)

**Authentication → URL Configuration**에 배포 주소를 추가합니다.

- Site URL: `https://<GitHub 사용자명>.github.io/RoutineChallenger/`
- Redirect URLs: `https://<GitHub 사용자명>.github.io/RoutineChallenger/**` 및 로컬 Next.js 개발용 `http://localhost:3000/**`

(저장소 이름·Pages URL이 다르면 실제 Pages 주소에 맞춥니다.)

Site URL을 `localhost:5173`으로 두면 기본 인증 메일 링크가 Vite 데모 주소로 이동합니다. 실제 웹 앱의 비밀번호 재설정 링크는 요청한 페이지의 origin과 경로로 돌아오며, Supabase는 해당 주소가 Redirect URLs에 등록되어 있는지 확인합니다. `localhost:5173/**`는 `apps/auth` Vite 데모에서 인증을 시험할 때만 추가하세요.

비밀번호 찾기에서 메일을 요청한 뒤, 링크를 열면 앱이 `PASSWORD_RECOVERY` 세션을 감지해 새 비밀번호 입력 화면을 표시합니다. 메일 링크는 만료되거나 한 번 사용하면 다시 쓸 수 없으므로, 오래된 링크 대신 가장 최근에 받은 메일의 링크를 사용합니다.

### CSP

production 빌드 시 `NEXT_PUBLIC_SUPABASE_URL` origin이 **Content-Security-Policy `connect-src`**에 포함됩니다(`apps/web/src/lib/contentSecurityPolicy.ts`).

### 배포했는데 예전 화면(로그인 없음)만 보일 때

코드는 올라갔지만 **빌드 시 Supabase Secrets가 비어 있으면** 배포본도 로그인 없이 IndexedDB만 동작합니다. (의도된 폴백)

1. GitHub **Settings → Secrets → Actions**에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`가 있는지 확인
2. Secrets를 **추가·수정한 뒤** 반드시 **다시 빌드** (Actions → CI and Deploy → **Re-run all jobs**, 또는 빈 커밋 push)
3. 배포 후 페이지에서 **보기 소스** → `Content-Security-Policy`에 `https://xxxx.supabase.co`가 **connect-src**에 있으면 성공
4. 시크릿 창 또는 **Ctrl+F5**로 캐시 없이 열기

로컬 `apps/web/.env.local`만 있고 Secrets가 없으면 **GitHub Pages에는 키가 전달되지 않습니다.**
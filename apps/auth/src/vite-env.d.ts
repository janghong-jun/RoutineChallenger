/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  /** 로그인 후 이동할 Routine Challenger 웹 앱 주소 (선택) */
  readonly VITE_MAIN_APP_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

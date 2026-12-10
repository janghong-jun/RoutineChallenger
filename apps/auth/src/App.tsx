import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';

import { getSession, getUserEmail, onAuthChange } from '@/auth/auth';
import { AuthForm, type AuthMode } from '@/components/AuthForm';
import { ProtectedPage } from '@/components/ProtectedPage';

type AppView = 'loading' | 'guest' | 'protected';

/** 세션 기반 화면 전환 및 인증 가드 */
export default function App() {
  const [view, setView] = useState<AppView>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('signIn');
  const [bootError, setBootError] = useState<string | null>(null);

  const applySession = useCallback((next: Session | null) => {
    setSession(next);
    setView(next ? 'protected' : 'guest');
  }, []);

  useEffect(() => {
    let unsubscribe: { unsubscribe: () => void } | undefined;

    try {
      // 구독을 먼저 걸어 로그인·로그아웃 이벤트를 놓치지 않음
      unsubscribe = onAuthChange((_event, nextSession) => {
        applySession(nextSession);
      });
    } catch {
      setBootError('환경 설정을 확인해 주세요. Supabase URL과 anon 키가 필요합니다.');
      setView('guest');
      return undefined;
    }

    void (async () => {
      try {
        const { data, error } = await getSession();
        if (error) {
          setBootError('세션을 불러오지 못했습니다. 새로 고침하거나 다시 로그인해 주세요.');
          setView('guest');
          return;
        }
        applySession(data.session);
      } catch {
        setBootError('환경 설정을 확인해 주세요. Supabase URL과 anon 키가 필요합니다.');
        setView('guest');
      }
    })();

    return () => {
      unsubscribe?.unsubscribe();
    };
  }, [applySession]);

  const email = getUserEmail(session?.user ?? null) ?? session?.user.user_metadata?.email ?? null;

  return (
    <div className="app-shell">
      {view === 'loading' && (
        <div className="app-loading" role="status" aria-live="polite">
          <span className="app-loading__spinner" aria-hidden="true" />
          <span>세션 확인 중…</span>
        </div>
      )}

      {view === 'guest' && (
        <>
          {bootError && (
            <p className="auth-form__message auth-form__message--visible" role="alert">
              {bootError}
            </p>
          )}
          <AuthForm mode={authMode} onModeChange={setAuthMode} onSessionChange={applySession} />
        </>
      )}

      {view === 'protected' && session && <ProtectedPage email={email ?? '이메일 정보 없음'} />}
    </div>
  );
}

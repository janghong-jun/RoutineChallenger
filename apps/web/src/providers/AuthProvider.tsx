'use client';

import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getSession, getUserEmail, onAuthChange, signOut } from '@/auth/auth';
import { AuthForm } from '@/components/Auth/AuthForm';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { clearCloudUserScope, pushUserSnapshot } from '@/lib/supabase/userDataSync';
import { StoreProvider } from '@/providers/StoreProvider';

type AuthContextValue = {
  configured: boolean;
  ready: boolean;
  session: Session | null;
  email: string | null;
  signOutAndSync: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth는 AuthProvider 안에서만 사용할 수 있습니다.');
  }
  return value;
}

type AuthProviderProps = {
  children: React.ReactNode;
  initialToday: string;
};

function AuthLoading() {
  return (
    <main
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        color: 'var(--text-secondary)',
      }}
      role="status"
      aria-live="polite"
    >
      세션 확인 중…
    </main>
  );
}

/** Supabase 인증 + 인증 후 Store(IndexedDB·클라우드) 부트 */
export function AuthProvider({ children, initialToday }: AuthProviderProps) {
  const configured = isSupabaseConfigured();
  const [ready, setReady] = useState(!configured);
  const [session, setSession] = useState<Session | null>(null);
  const [authEpoch, setAuthEpoch] = useState(0);

  const applySession = useCallback((next: Session | null) => {
    setSession(next);
    if (next) {
      setAuthEpoch(epoch => epoch + 1);
    }
  }, []);

  useEffect(() => {
    if (!configured) {
      return undefined;
    }

    let active = true;
    let unsubscribe: { unsubscribe: () => void } | undefined;

    const finishBoot = () => {
      if (active) {
        setReady(true);
      }
    };

    try {
      unsubscribe = onAuthChange((_event, nextSession) => {
        applySession(nextSession);
        finishBoot();
      });
    } catch {
      // 구독 실패 시에도 아래 getSession() finally에서 finishBoot 호출
    }

    void (async () => {
      try {
        const { data } = await getSession();
        if (active) {
          applySession(data.session);
        }
      } finally {
        finishBoot();
      }
    })();

    return () => {
      active = false;
      unsubscribe?.unsubscribe();
    };
  }, [applySession, configured]);

  const signOutAndSync = useCallback(async () => {
    if (!configured) {
      return;
    }
    const userId = session?.user.id;
    if (userId) {
      try {
        await pushUserSnapshot(userId);
      } catch {
        // 로그아웃은 계속 진행 (로컬 데이터는 유지)
      }
    }
    await signOut();
    clearCloudUserScope();
    applySession(null);
  }, [applySession, configured, session?.user.id]);

  const contextValue = useMemo<AuthContextValue>(
    () => ({
      configured,
      ready,
      session,
      email: getUserEmail(session?.user ?? null),
      signOutAndSync,
    }),
    [configured, ready, session, signOutAndSync]
  );

  if (!configured) {
    return (
      <AuthContext.Provider value={contextValue}>
        <StoreProvider initialToday={initialToday} cloudUserId={null} bootEpoch={0}>
          {children}
        </StoreProvider>
      </AuthContext.Provider>
    );
  }

  if (!ready) {
    return <AuthLoading />;
  }

  if (!session) {
    return (
      <AuthContext.Provider value={contextValue}>
        <AuthForm onSessionChange={applySession} />
      </AuthContext.Provider>
    );
  }

  return (
    <AuthContext.Provider value={contextValue}>
      <StoreProvider
        initialToday={initialToday}
        cloudUserId={session.user.id}
        bootEpoch={authEpoch}
      >
        {children}
      </StoreProvider>
    </AuthContext.Provider>
  );
}

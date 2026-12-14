'use client';

type NativeBackHandler = () => boolean;

const handlers: NativeBackHandler[] = [];

/** Android WebView 뒤로가기 시 최상위 오버레이부터 닫기 (true = 처리됨) */
export function pushNativeBackHandler(handler: NativeBackHandler): () => void {
  handlers.push(handler);
  return () => {
    const index = handlers.lastIndexOf(handler);
    if (index >= 0) handlers.splice(index, 1);
  };
}

export function consumeNativeBack(): boolean {
  for (let index = handlers.length - 1; index >= 0; index -= 1) {
    if (handlers[index]()) return true;
  }
  return false;
}

export function installNativeBackBridge(): void {
  if (typeof window === 'undefined') return;
  window.__rcNativeBack = consumeNativeBack;
}

declare global {
  interface Window {
    __rcNativeBack?: () => boolean;
  }
}

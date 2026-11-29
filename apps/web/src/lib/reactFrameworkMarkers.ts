/**
 * Next.js / React 19 정적 HTML에 남는 스트리밍 마커(div[hidden], template[data-dgst] 등)를
 * 스크린리더(TalkBack 등) 탐색에서 빼기 위한 정리.
 */

const MEANINGFUL_SELECTOR =
  'img, video, audio, input, textarea, select, button, a[href], iframe, [role]';

function isFrameworkShellDiv(el: HTMLDivElement): boolean {
  if (!el.hasAttribute('hidden')) {
    return false;
  }
  if (el.querySelector(MEANINGFUL_SELECTOR)) {
    return false;
  }
  return (el.textContent ?? '').trim() === '';
}

function muteFrameworkTemplate(el: HTMLTemplateElement): void {
  if (!el.hasAttribute('data-dgst')) {
    return;
  }
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('hidden', '');
}

/** DOM에서 프레임워크 전용 노드만 정리 (하이드레이션용 실제 콘텐츠는 건드리지 않음). */
export function sanitizeReactFrameworkMarkers(root: ParentNode = document.body): void {
  if (typeof document === 'undefined') {
    return;
  }

  root.querySelectorAll<HTMLDivElement>('div[hidden]').forEach(el => {
    if (isFrameworkShellDiv(el)) {
      el.remove();
    }
  });

  root.querySelectorAll<HTMLTemplateElement>('template[data-dgst]').forEach(muteFrameworkTemplate);
}

/** 첫 페인트 직전(인라인 스크립트용). body가 없으면 DOMContentLoaded 때 재시도. */
export const FRAMEWORK_MARKER_CLEANUP_SCRIPT = `(function () {
  function run() {
    if (!document.body) return;
    document.querySelectorAll('div[hidden]').forEach(function (el) {
      if (el.querySelector('img, video, audio, input, textarea, select, button, a[href], iframe, [role]')) return;
      if ((el.textContent || '').trim() !== '') return;
      el.remove();
    });
    document.querySelectorAll('template[data-dgst]').forEach(function (el) {
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('hidden', '');
    });
  }
  if (document.body) run();
  else document.addEventListener('DOMContentLoaded', run, { once: true });
})();`;

export function startFrameworkMarkerObserver(): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  let scheduled = false;
  const flush = () => {
    scheduled = false;
    sanitizeReactFrameworkMarkers();
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(flush);
  };

  const observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true });
  schedule();

  return () => observer.disconnect();
}

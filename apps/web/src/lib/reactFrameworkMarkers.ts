/**
 * Next.js / React 19 정적 HTML에 남는 스트리밍 마커(div[hidden], template[data-dgst] 등)를
 * 스크린리더(TalkBack 등) 탐색에서 빼기 위한 정리.
 */

const MEANINGFUL_SELECTOR =
  'img, video, audio, input, textarea, select, button, a[href], iframe, [role]';

/** Next.js 스트리밍 주석(`<!--$-->`, `<!--$!-->` 등)만 포함한 hidden 셸인지 판별한다. */
function isFrameworkShellDiv(el: HTMLDivElement): boolean {
  if (!el.hasAttribute('hidden')) {
    return false;
  }
  if (el.querySelector(MEANINGFUL_SELECTOR)) {
    return false;
  }
  if ((el.textContent ?? '').trim() !== '') {
    return false;
  }

  let hasStreamingComment = false;
  for (const node of el.childNodes) {
    if (node.nodeType === Node.COMMENT_NODE) {
      const data = node.textContent ?? '';
      if (/^\$/.test(data)) {
        hasStreamingComment = true;
      }
    } else if (node.nodeType === Node.TEXT_NODE) {
      if ((node.textContent ?? '').trim() !== '') {
        return false;
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      return false;
    }
  }

  return hasStreamingComment;
}

function muteFrameworkTemplate(el: HTMLTemplateElement): void {
  if (!el.hasAttribute('data-dgst')) {
    return;
  }
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('hidden', '');
}

function muteFrameworkShellDiv(el: HTMLDivElement): void {
  if (el.hasAttribute('data-rc-framework-muted')) {
    return;
  }
  el.setAttribute('data-rc-framework-muted', '');
  el.setAttribute('aria-hidden', 'true');
}

/**
 * DOM에서 프레임워크 전용 노드만 정리.
 * 노드는 제거하지 않는다 — Next dev·클라이언트 라우팅 시 React가 같은 노드를 관리해 remove() 시 오류가 난다.
 * 정적 배포 HTML은 build 후 `strip-next-streaming-markers.mjs`에서 제거한다.
 */
export function sanitizeReactFrameworkMarkers(root: ParentNode = document.body): void {
  if (typeof document === 'undefined') {
    return;
  }

  root.querySelectorAll<HTMLDivElement>('div[hidden]').forEach(el => {
    if (isFrameworkShellDiv(el)) {
      muteFrameworkShellDiv(el);
    }
  });

  root.querySelectorAll<HTMLTemplateElement>('template[data-dgst]').forEach(muteFrameworkTemplate);
}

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

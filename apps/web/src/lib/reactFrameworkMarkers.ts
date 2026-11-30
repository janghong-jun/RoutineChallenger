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

/**
 * DOM에서 프레임워크 전용 노드만 정리.
 * 빈 `div[hidden]`(메타데이터 경계 등)은 건드리지 않으며, 하이드레이션 이후에만 호출해야 한다.
 */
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

'use client';

import { useEffect, useState } from 'react';

const KEYS = [
  ['inset-top', '--rc-inset-top'],
  ['inset-bottom', '--rc-inset-bottom'],
  ['tappable', '--rc-inset-bottom-tappable'],
  ['ime', '--rc-inset-ime'],
] as const;

export function InsetDebugOverlay() {
  const [text, setText] = useState('');

  useEffect(() => {
    const root = document.documentElement;

    // CSS 변수가 실제로 몇 px로 해석되는지 재는 프로브
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:absolute;visibility:hidden;pointer-events:none;' +
      'padding-top:var(--rc-inset-top,0px);padding-bottom:var(--rc-inset-bottom,0px);';
    document.body.appendChild(probe);

    const update = () => {
      const cs = getComputedStyle(probe);
      const lines = [
        `계산된 top    : ${cs.paddingTop}`,
        `계산된 bottom : ${cs.paddingBottom}`,
        ...KEYS.map(
          ([label, key]) =>
            `inline ${label.padEnd(12)}: ${root.style.getPropertyValue(key) || '(없음)'}`
        ),
        `navMode       : ${root.dataset.navMode ?? '-'}`,
        `nativeApp     : ${root.dataset.nativeApp ?? '-'}`,
        `innerHeight   : ${window.innerHeight}`,
        `screenHeight  : ${screen.height}`,
      ];
      setText(lines.join('\n'));
    };

    update();
    window.addEventListener('rc-insets', update);
    window.addEventListener('resize', update);
    const timer = window.setInterval(update, 1000);

    return () => {
      window.removeEventListener('rc-insets', update);
      window.removeEventListener('resize', update);
      window.clearInterval(timer);
      probe.remove();
    };
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        left: 8,
        top: 'calc(var(--rc-inset-top, 0px) + 8px)',
        zIndex: 99999,
        background: 'rgba(0,0,0,.75)',
        color: '#0f0',
        font: '11px/1.5 monospace',
        padding: '6px 8px',
        borderRadius: 6,
        pointerEvents: 'none',
        whiteSpace: 'pre',
      }}
    >
      {text}
    </div>
  );
}

import { useEffect } from 'react';

// Let CSS handle hover and focus. Only write coordinates on the surfaces under the pointer.
export function Spotlight() {
  useEffect(() => {
    const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    function move(event: PointerEvent) {
      if (!enabled.matches || event.pointerType === 'touch') return;
      const surfaces = event.composedPath().filter((el): el is HTMLElement =>
        el instanceof HTMLElement && el.matches('.drop-area, button:not(:disabled)'));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        for (const surface of surfaces) {
          const rect = surface.getBoundingClientRect();
          surface.style.setProperty('--light-x', event.clientX - rect.left + 'px');
          surface.style.setProperty('--light-y', event.clientY - rect.top + 'px');
        }
      });
    }
    document.addEventListener('pointermove', move, { passive: true });
    return () => {
      document.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}

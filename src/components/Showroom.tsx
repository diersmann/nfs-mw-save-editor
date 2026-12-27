import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

export function Showroom() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [reset, setReset] = useState<(() => void) | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const element = canvas.current!;
    const { signal } = controller;
    import('./viewer').then(async ({ mountViewer }) => {
      if (signal.aborted) return;
      const restore = await mountViewer(element, signal);
      if (!signal.aborted) setReset(() => restore);
    }).catch(() => { if (!signal.aborted) setReset(null); });
    return () => controller.abort();
  }, []);
  return (
    <div className="showroom" data-ready={!!reset}>
      <img src="/car.webp" alt="BMW M3 GTR" draggable={false} />
      <canvas ref={canvas} tabIndex={reset ? 0 : -1} aria-hidden={!reset}
        aria-label="3D BMW M3 GTR. Drag or use arrow keys to rotate. Home resets the view." />
      {reset && <div className="viewer-actions">
        <a className="text-xs underline underline-offset-4" href="/model-credits.txt" target="_blank" rel="noreferrer">Model credits</a>
        <span>Drag to rotate</span>
        <button type="button" onClick={reset} aria-label="Reset car view" title="Reset car view"><RotateCcw size={16} /></button>
      </div>}
    </div>
  );
}

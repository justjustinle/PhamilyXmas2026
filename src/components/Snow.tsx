import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../lib/motion';

/** Gentle, low-density falling snow on a canvas behind the content. */
export function Snow() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reduced) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    type Flake = { x: number; y: number; r: number; vy: number; drift: number; phase: number; a: number };
    let flakes: Flake[] = [];

    const make = (anywhere: boolean): Flake => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r: 1 + Math.random() * 2.4,
      vy: 0.25 + Math.random() * 0.55,
      drift: 0.3 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      a: 0.45 + Math.random() * 0.45,
    });

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Low density: roughly one flake per 14k px², capped for small phones.
      const target = Math.min(70, Math.round((w * h) / 14000));
      flakes = Array.from({ length: target }, () => make(true));
    };
    resize();
    window.addEventListener('resize', resize);

    const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(3, (t - last) / 16.7);
      last = t;
      ctx.clearRect(0, 0, w, h);
      // On the light background a faint pine outline keeps white flakes visible.
      const outline = !darkMq.matches;
      ctx.strokeStyle = 'rgba(15,41,30,0.18)';
      ctx.lineWidth = 0.6;
      for (const f of flakes) {
        f.phase += 0.01 * dt;
        f.y += f.vy * dt;
        f.x += Math.sin(f.phase) * f.drift * 0.4 * dt;
        if (f.y > h + 10) Object.assign(f, make(false));
        if (f.x < -10) f.x = w + 10;
        if (f.x > w + 10) f.x = -10;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.a})`;
        ctx.fill();
        if (outline) ctx.stroke();
      }
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const onVis = () => (document.hidden ? cancelAnimationFrame(raf) : start());
    document.addEventListener('visibilitychange', onVis);
    start();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reduced]);

  if (reduced) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="snow-canvas pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}

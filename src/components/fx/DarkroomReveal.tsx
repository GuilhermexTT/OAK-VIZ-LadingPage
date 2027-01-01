'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';

const GRID_X = 20;
const GRID_Y = 14;
const DONE_AT = 0.55;

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/**
 * "Câmara escura" no fim do portfólio: uma foto chega em negativo, sob luz vermelha,
 * e se revela onde o mouse ou o dedo passa. Revelada, a luz acende e aparece o convite de contato.
 * Se ninguém mexer, ela se revela sozinha devagar depois que aparece na tela.
 */
export default function DarkroomReveal({ imageUrl, title }: { imageUrl?: string; title?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(boxRef, { amount: 0.5 });
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState(0);
  const grid = useRef(new Uint8Array(GRID_X * GRID_Y));
  const ready = useRef(false);
  const doneRef = useRef(false);
  const lastInput = useRef(0);
  const last = useRef<{ x: number; y: number } | null>(null);
  const src = imageUrl ? getOptimizedCloudinaryUrl(imageUrl, 1600) : '';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !src) return;
    const img = new Image();
    let cancelled = false;
    const paint = () => {
      if (cancelled || doneRef.current) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawCover(ctx, img, w, h);
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#e9a36a';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      grid.current.fill(0);
      ready.current = true;
    };
    img.onload = paint;
    img.src = src;
    if (img.complete && img.naturalWidth) paint();
    const onResize = () => img.naturalWidth && paint();
    window.addEventListener('resize', onResize);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
    };
  }, [src]);

  const develop = useCallback(
    (x: number, y: number, radius: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !ready.current || doneRef.current) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const from = last.current ?? { x, y };
      const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (radius * 0.35)));
      ctx.globalCompositeOperation = 'destination-out';
      for (let s = 1; s <= steps; s++) {
        const cx = from.x + ((x - from.x) * s) / steps;
        const cy = from.y + ((y - from.y) * s) / steps;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        g.addColorStop(0, 'rgba(0,0,0,0.55)');
        g.addColorStop(0.6, 'rgba(0,0,0,0.25)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        const gx0 = Math.max(0, Math.floor(((cx - radius * 0.6) / w) * GRID_X));
        const gx1 = Math.min(GRID_X - 1, Math.floor(((cx + radius * 0.6) / w) * GRID_X));
        const gy0 = Math.max(0, Math.floor(((cy - radius * 0.6) / h) * GRID_Y));
        const gy1 = Math.min(GRID_Y - 1, Math.floor(((cy + radius * 0.6) / h) * GRID_Y));
        for (let gy = gy0; gy <= gy1; gy++)
          for (let gx = gx0; gx <= gx1; gx++) {
            const k = gy * GRID_X + gx;
            if (grid.current[k] < 3) grid.current[k]++;
          }
      }
      ctx.globalCompositeOperation = 'source-over';
      last.current = { x, y };
      let covered = 0;
      for (let k = 0; k < grid.current.length; k++) covered += grid.current[k] >= 2 ? 1 : 0;
      const p = covered / grid.current.length;
      setProgress(p);
      if (p >= DONE_AT) {
        doneRef.current = true;
        setDone(true);
      }
    },
    [setProgress, setDone],
  );

  // Revela sozinha, devagar, quando está na tela e ninguém mexe.
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    let t0 = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const canvas = canvasRef.current;
      if (!canvas || doneRef.current || !ready.current) return;
      if (performance.now() - lastInput.current < 3500) {
        t0 = 0;
        return;
      }
      if (!t0) {
        t0 = t;
        last.current = null;
      }
      const s = (t - t0) / 1000;
      if (s < 2.5) return; // dá um tempo para a pessoa tentar primeiro
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const k = Math.min(1, 0.25 + (s - 2.5) * 0.06);
      develop(w / 2 + Math.sin(s * 1.1) * w * 0.42 * k, h / 2 + Math.cos(s * 0.7) * h * 0.4 * k, Math.max(w, h) * 0.06);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [develop, inView]);

  const onMove = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    if (performance.now() - lastInput.current > 300) last.current = null;
    lastInput.current = performance.now();
    develop(e.clientX - r.left, e.clientY - r.top, Math.max(r.width, r.height) * (e.pointerType === 'mouse' ? 0.07 : 0.1));
  };

  if (!src) return null;
  const pct = Math.min(100, Math.round((progress / DONE_AT) * 100));

  return (
    <section className="bg-[#120403] text-[#F8F6E5] py-16 md:py-24 px-4" style={{ background: 'linear-gradient(0deg, #120403, #120403)', forcedColorAdjust: 'none' }}>
      <div className="container mx-auto max-w-5xl">
        <div className="text-center mb-8 md:mb-10">
          <p className="text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-[#ff8a70] flex items-center justify-center gap-2">
            <span className={`w-2 h-2 rounded-full ${done ? 'bg-[#F8F6E5]' : 'bg-[#ff3b1f] animate-pulse'}`} />
            {done ? 'Luz acesa' : 'Câmara escura'}
          </p>
          <h2 className="mt-4 font-classic italic font-light text-3xl md:text-5xl">
            {done ? 'Revelada.' : 'Passe o dedo para revelar'}
          </h2>
          <p className="mt-3 text-sm md:text-base text-[#F8F6E5]/60 font-light">
            {done ? 'Toda foto começa assim: no escuro, até ganhar luz.' : 'Uma última foto, ainda em negativo, como saiu do filme.'}
          </p>
        </div>

        <div
          ref={boxRef}
          onPointerMove={onMove}
          onPointerDown={onMove}
          data-cursor="hide"
          className="relative w-full aspect-[4/5] md:aspect-[16/9] overflow-hidden rounded-sm bg-black touch-pan-y select-none shadow-[0_30px_80px_rgba(0,0,0,0.6)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={title ?? 'Foto Oak Viz'} className="absolute inset-0 w-full h-full object-cover" draggable={false} />
          <motion.canvas ref={canvasRef} aria-hidden className="absolute inset-0 w-full h-full" animate={{ opacity: done ? 0 : 1 }} transition={{ duration: 1.4 }} />
          <motion.div
            aria-hidden
            className="absolute inset-0 pointer-events-none mix-blend-multiply bg-[radial-gradient(ellipse_at_50%_0%,#ff5a3c_0%,#b3160b_45%,#3b0603_100%)]"
            animate={{ opacity: done ? 0 : 0.75 }}
            transition={{ duration: 1.6 }}
          />
          <div className="absolute inset-x-3 bottom-3 md:inset-x-5 md:bottom-4 flex items-end justify-between text-[10px] md:text-[11px] font-semibold tracking-[0.2em] pointer-events-none">
            <span className="text-[#ff8a70]">{done ? '' : 'NEGATIVO'}</span>
            <div className="w-28 md:w-44">
              <div className="flex justify-between mb-1.5 text-[#ff8a70]">
                <span>REVELADO</span>
                <span className="tabular-nums">{pct}%</span>
              </div>
              <div className="h-[2px] bg-[#ff8a70]/25">
                <div className="h-full bg-[#ff8a70] transition-[width] duration-300" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <motion.div className="text-center mt-10" animate={{ opacity: done ? 1 : 0.35 }} transition={{ duration: 1 }}>
          <Link
            href="/#contato"
            className="inline-flex items-center bg-[#D19C57] text-branco-creme-1 px-10 py-4 rounded-full text-[10px] md:text-[11px] font-bold tracking-[0.3em] uppercase force-light-button hover:bg-[#F8F6E5] hover:text-[#14250A] transition-colors"
          >
            Quero fotos assim
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

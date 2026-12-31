'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import { useIntroDelay } from '@/components/fx/useIntroDelay';
import HeroTitle from '@/components/fx/HeroTitle';
import type { HeroPhoto } from '@/components/HeroVisor';

const GRID_X = 24;
const GRID_Y = 16;
const DONE_AT = 0.5; // fração da foto revelada para considerar pronta

/** Desenha a imagem como `object-fit: cover` no canvas. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/**
 * Abertura "Câmara escura": a foto chega em negativo, sob a luz vermelha do laboratório.
 * Passar o mouse ou o dedo revela a foto, como no banho do revelador. Quando ela está revelada,
 * a luz acende, o nome do projeto aparece e logo depois chega o próximo negativo.
 */
export default function HeroRevelacao({ photos = [] }: { photos?: HeroPhoto[] }) {
  const ref = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { delay, go } = useIntroDelay();
  const list = photos.filter((p) => p.imageUrl);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [brush, setBrush] = useState({ x: -200, y: -200, on: false });

  const grid = useRef<Uint8Array>(new Uint8Array(GRID_X * GRID_Y));
  const ready = useRef(false);
  const lastInput = useRef(0);
  const doneRef = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  const photo = list[index];
  const src = photo ? getOptimizedCloudinaryUrl(photo.imageUrl, 1600) : '';

  // Prepara o negativo no canvas sempre que a foto muda.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !src) return;
    ready.current = false;
    doneRef.current = false;
    setDone(false);
    setProgress(0);
    setSeconds(0);
    grid.current.fill(0);
    last.current = null;
    const img = new Image();
    img.decoding = 'async';
    let cancelled = false;
    const paint = () => {
      if (cancelled) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      drawCover(ctx, img, w, h);
      // inverte as cores (negativo)
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      // máscara laranja do filme colorido
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#e9a36a';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      ready.current = true;
    };
    img.onload = paint;
    img.src = src;
    if (img.complete && img.naturalWidth) paint();
    const onResize = () => img.complete && img.naturalWidth && !doneRef.current && paint();
    window.addEventListener('resize', onResize);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
    };
  }, [src]);

  const next = useCallback(() => {
    if (list.length < 2) return;
    setIndex((i) => (i + 1) % list.length);
  }, [list.length, setIndex]);

  // Apaga o negativo onde o "pincel" passa.
  const develop = useCallback((x: number, y: number, radius: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !ready.current || doneRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const from = last.current ?? { x, y };
    const dist = Math.hypot(x - from.x, y - from.y);
    const steps = Math.max(1, Math.ceil(dist / (radius * 0.35)));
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
      // marca as células da grade que o pincel cobriu
      const gx0 = Math.max(0, Math.floor(((cx - radius * 0.6) / w) * GRID_X));
      const gx1 = Math.min(GRID_X - 1, Math.floor(((cx + radius * 0.6) / w) * GRID_X));
      const gy0 = Math.max(0, Math.floor(((cy - radius * 0.6) / h) * GRID_Y));
      const gy1 = Math.min(GRID_Y - 1, Math.floor(((cy + radius * 0.6) / h) * GRID_Y));
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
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
  }, [setProgress, setDone]);

  // Quando revela: a foto aparece inteira, e o próximo negativo chega depois de um tempo.
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(next, 4200);
    return () => clearTimeout(t);
  }, [done, next]);

  // Cronômetro do laboratório
  useEffect(() => {
    const t = setInterval(() => !doneRef.current && setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Sem ninguém mexendo (principalmente no celular), a foto se revela sozinha, como agitando a bandeja.
  useEffect(() => {
    let raf = 0;
    let t0 = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const canvas = canvasRef.current;
      if (!canvas || doneRef.current || !ready.current) return;
      if (performance.now() - lastInput.current < 2500) {
        t0 = 0;
        return;
      }
      if (!t0) {
        t0 = t;
        last.current = null;
      }
      const s = (t - t0) / 1000;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const x = w / 2 + Math.sin(s * 1.3) * w * 0.42 * Math.min(1, 0.3 + s * 0.08);
      const y = h / 2 + Math.cos(s * 0.83) * h * 0.4 * Math.min(1, 0.3 + s * 0.08);
      develop(x, y, Math.max(w, h) * 0.07);
    };
    if (go) raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [develop, go]);

  const onMove = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (performance.now() - lastInput.current > 300) last.current = null;
    lastInput.current = performance.now();
    setBrush({ x: e.clientX - r.left, y: e.clientY - r.top, on: true });
    develop(x, y, Math.max(r.width, r.height) * (e.pointerType === 'mouse' ? 0.06 : 0.09));
  };

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const fade = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <section
      ref={ref}
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={() => setBrush((b) => ({ ...b, on: false }))}
      data-cursor="hide"
      className="relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-[#120403] text-[#F8F6E5] select-none touch-pan-y"
    >
      <motion.div className="absolute inset-0" style={{ scale }}>
        <AnimatePresence initial={false}>
          <motion.div
            key={index}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
          >
            {/* positivo por baixo */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={photo?.title ?? 'Foto Oak Viz'} className="absolute inset-0 w-full h-full object-cover" draggable={false} />
          </motion.div>
        </AnimatePresence>
        {/* negativo por cima, apagado pelo pincel */}
        <motion.canvas
          ref={canvasRef}
          aria-hidden
          className="absolute inset-0 w-full h-full"
          animate={{ opacity: done ? 0 : 1 }}
          transition={{ duration: done ? 1.4 : 0.6 }}
        />
      </motion.div>

      {/* luz vermelha de segurança: some quando a foto está revelada ("acende a luz") */}
      <motion.div
        aria-hidden
        className="absolute inset-0 pointer-events-none mix-blend-multiply bg-[radial-gradient(ellipse_at_50%_0%,#ff5a3c_0%,#b3160b_45%,#3b0603_100%)]"
        animate={{ opacity: done ? 0 : 0.78 }}
        transition={{ duration: 1.6 }}
      />
      <div aria-hidden className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(10,2,1,0.75)_100%)]" />

      {/* pincel do revelador */}
      <motion.div
        aria-hidden
        className="absolute z-20 w-28 h-28 md:w-32 md:h-32 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ffb4a0]/60 pointer-events-none hidden md:block"
        style={{ left: brush.x, top: brush.y }}
        animate={{ opacity: brush.on && !done ? 1 : 0, scale: brush.on ? 1 : 0.6 }}
      />

      {/* painel do laboratório */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: go ? 1 : 0 }}
        transition={{ duration: 1, delay: delay + 0.3 }}
        className="absolute inset-x-4 top-24 md:inset-x-10 md:top-28 z-20 flex justify-between text-[10px] md:text-[11px] font-semibold tracking-[0.2em] tabular-nums pointer-events-none"
      >
        <span className="flex items-center gap-2 text-[#ff8a70]">
          <span className={`w-2 h-2 rounded-full ${done ? 'bg-[#F8F6E5]' : 'bg-[#ff3b1f] animate-pulse'}`} />
          {done ? 'LUZ ACESA' : 'LUZ DE SEGURANÇA'}
        </span>
        <span className="text-[#ff8a70]">
          REVELADOR {mm}:{ss}
        </span>
      </motion.div>

      <motion.div style={{ opacity: fade }} className="relative z-30 h-full container mx-auto px-4 flex flex-col items-center justify-center pointer-events-none">
        <motion.div animate={{ opacity: done ? 0.55 : 1, scale: done ? 0.97 : 1 }} transition={{ duration: 1 }}>
          <HeroTitle
            delay={delay}
            go={go}
            hint={
              <>
                <span className="hidden md:inline">Passe o mouse para revelar a foto</span>
                <span className="md:hidden">Passe o dedo para revelar a foto</span>
              </>
            }
          />
        </motion.div>
      </motion.div>

      {/* barra de revelação e nome do projeto */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: go ? 1 : 0 }}
        transition={{ duration: 1, delay: delay + 0.6 }}
        className="absolute z-30 inset-x-4 bottom-6 md:inset-x-10 md:bottom-8 flex items-end justify-between gap-4 text-[10px] md:text-[11px] font-semibold tracking-[0.2em]"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${index}-${done}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="normal-case tracking-[0.15em]"
          >
            {done && photo?.slug ? (
              <Link href={`/projeto/${photo.slug}`} data-cursor="Ver" className="text-sm md:text-base text-[#F8F6E5] hover:text-[#D19C57] transition-colors">
                {photo.title} →
              </Link>
            ) : (
              <span className="text-[#ff8a70]">
                Negativo {String(index + 1).padStart(2, '0')}/{String(list.length).padStart(2, '0')}
              </span>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="w-28 md:w-48">
          <div className="flex justify-between mb-1.5 text-[#ff8a70]">
            <span>REVELADO</span>
            <span className="tabular-nums">{Math.min(100, Math.round((progress / DONE_AT) * 100))}%</span>
          </div>
          <div className="h-[2px] bg-[#ff8a70]/25">
            <div className="h-full bg-[#ff8a70] transition-[width] duration-300" style={{ width: `${Math.min(100, (progress / DONE_AT) * 100)}%` }} />
          </div>
        </div>
      </motion.div>
    </section>
  );
}

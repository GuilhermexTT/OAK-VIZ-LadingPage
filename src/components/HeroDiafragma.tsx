'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import { usePointer } from '@/components/fx/usePointer';
import { useIntroDelay } from '@/components/fx/useIntroDelay';
import HeroTitle from '@/components/fx/HeroTitle';
import type { HeroPhoto } from '@/components/HeroVisor';

const BLADES = 8;
const STOPS = ['f/22', 'f/16', 'f/11', 'f/8', 'f/5.6', 'f/4', 'f/2.8', 'f/2', 'f/1.4'];
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/**
 * Abertura "Diafragma": a foto aparece pela abertura das lâminas de uma lente.
 * Rolar a página abre o diafragma (de f/22 até f/1.4) até a foto tomar a tela inteira.
 * Clicar ou tocar fecha e abre as lâminas como um obturador e troca a foto.
 */
export default function HeroDiafragma({ photos = [] }: { photos?: HeroPhoto[] }) {
  const ref = useRef<HTMLElement>(null);
  const { delay, go } = useIntroDelay();
  const { x: px, y: py } = usePointer();
  const list = photos.filter((p) => p.imageUrl);
  const [index, setIndex] = useState(0);
  const [size, setSize] = useState({ w: 1280, h: 800 });
  const [stop, setStop] = useState(STOPS[0]);
  const [openNow, setOpenNow] = useState(0);
  const shut = useMotionValue(0);
  const entry = useMotionValue(0);
  const lastShot = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // As lâminas abrem na entrada, depois da abertura com o logo.
  useEffect(() => {
    if (!go) return;
    const c = animate(entry, 1, { duration: 1.6, delay: Math.max(0, delay), ease: [0.16, 1, 0.3, 1] });
    return () => c.stop();
  }, [go, delay, entry]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const open = useTransform(scrollYProgress, [0, 0.75], [0, 1], { clamp: true });

  const geometry = useTransform([open, shut, px, entry] as const, (vals: number[]) => {
    const [o, s, x, e] = vals;
    const { w, h } = size;
    const rMin = Math.min(w, h) * (w < 768 ? 0.3 : 0.24);
    const rMax = (Math.hypot(w, h) / 2 / Math.cos(Math.PI / BLADES)) * 1.04;
    const r = (rMin + (rMax - rMin) * easeInOut(o)) * (1 - s) * e;
    const rot = -22 + o * 75 + x * 6 + s * 40;
    const cx = w / 2;
    const cy = h / 2;
    const pts = Array.from({ length: BLADES }, (_, i) => {
      const a = ((rot + (i * 360) / BLADES) * Math.PI) / 180;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
    });
    return { pts, rot, cx, cy };
  });

  const clip = useTransform(geometry, ({ pts }) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`);
  // Bordas das lâminas: cada lado do polígono continua para fora, como as lâminas sobrepostas.
  const edges = useTransform(geometry, ({ pts }) =>
    pts
      .map((p, i) => {
        const q = pts[(i + 1) % pts.length];
        const dx = q[0] - p[0];
        const dy = q[1] - p[1];
        const len = Math.hypot(dx, dy) || 1;
        const far = 4000;
        return `M${p[0].toFixed(1)} ${p[1].toFixed(1)} L${(q[0] + (dx / len) * far).toFixed(1)} ${(q[1] + (dy / len) * far).toFixed(1)}`;
      })
      .join(' '),
  );
  const bladeRot = useTransform(geometry, ({ rot }) => `rotate(${rot}deg)`);

  useMotionValueEvent(open, 'change', (o) => {
    setOpenNow(o);
    const s = STOPS[Math.min(STOPS.length - 1, Math.round(o * (STOPS.length - 1)))];
    setStop((v) => (v === s ? v : s));
  });

  const shoot = useCallback(async () => {
    if (busy.current || list.length < 2) return;
    busy.current = true;
    lastShot.current = performance.now();
    await animate(shut, 1, { duration: 0.16, ease: [0.7, 0, 0.84, 0] });
    setIndex((i) => (i + 1) % list.length);
    await animate(shut, 0, { duration: 0.45, ease: [0.16, 1, 0.3, 1] });
    busy.current = false;
  }, [list.length, shut]);

  useEffect(() => {
    const t = setInterval(() => {
      if (performance.now() - lastShot.current > 6000) shoot();
    }, 1000);
    return () => clearInterval(t);
  }, [shoot]);

  const onClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    shoot();
  };

  const titleOpacity = useTransform(open, [0, 0.3], [1, 0]);
  const infoOpacity = useTransform(open, [0.55, 0.85], [0, 1]);
  const photoScale = useTransform(open, [0, 1], [1.25, 1]);
  const ringRot = useTransform(open, [0, 1], [0, -140]);
  const photo = list[index];
  const src = photo ? getOptimizedCloudinaryUrl(photo.imageUrl, 1920) : '';

  return (
    <section ref={ref} onClick={onClick} className="relative h-[230svh] w-full bg-[#0d0d0c] text-[#F8F6E5] select-none">
      <div className="sticky top-0 h-[100svh] min-h-[560px] w-full overflow-hidden">
        {/* lâminas: metal escuro com reflexos que giram junto */}
        <motion.div
          aria-hidden
          className="absolute left-1/2 top-1/2 w-[260vmax] h-[260vmax] -translate-x-1/2 -translate-y-1/2"
          style={{ transform: bladeRot }}
        >
          <div className="w-full h-full bg-[repeating-conic-gradient(from_0deg,#141413_0deg,#2a2926_22deg,#151514_45deg)]" />
        </motion.div>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_20%,rgba(0,0,0,0.65)_75%)]" />

        {/* foto pela abertura */}
        <motion.div className="absolute inset-0" style={{ clipPath: clip, WebkitClipPath: clip }}>
          <motion.div className="absolute inset-0" style={{ scale: photoScale }}>
            <AnimatePresence initial={false}>
              <motion.div key={index} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={photo?.title ?? 'Foto Oak Viz'} className="absolute inset-0 w-full h-full object-cover" draggable={false} />
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <div aria-hidden className="absolute inset-0" style={{ background: `rgba(10,10,9,${0.45 * (1 - openNow)})` }} />
        </motion.div>

        {/* bordas das lâminas */}
        <svg aria-hidden className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${size.w} ${size.h}`} preserveAspectRatio="none">
          <motion.path d={edges} stroke="rgba(248,246,229,0.16)" strokeWidth={1.2} fill="none" />
        </svg>

        {/* anel da lente com as aberturas gravadas */}
        <motion.div
          aria-hidden
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{ opacity: titleOpacity }}
        >
          <motion.svg viewBox="0 0 200 200" className="w-[92vmin] h-[92vmin] md:w-[78vmin] md:h-[78vmin]" style={{ rotate: ringRot }}>
            <circle cx="100" cy="100" r="97" fill="none" stroke="rgba(248,246,229,0.18)" strokeWidth="0.4" />
            {Array.from({ length: 72 }).map((_, i) => (
              <line key={i} x1="100" y1="3" x2="100" y2={i % 6 === 0 ? 7 : 5} stroke="rgba(248,246,229,0.3)" strokeWidth="0.35" transform={`rotate(${i * 5} 100 100)`} />
            ))}
            {STOPS.map((s, i) => (
              <text key={s} className="hidden md:block" x="100" y="13" textAnchor="middle" fontSize="4" fill={s === stop ? '#D19C57' : 'rgba(248,246,229,0.55)'} fontWeight="700" letterSpacing="0.5" transform={`rotate(${-80 + i * 20} 100 100)`}>
                {s.replace('f/', '')}
              </text>
            ))}
          </motion.svg>
        </motion.div>

        {/* leitura da lente */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: go ? 1 : 0 }}
          transition={{ delay: delay + 0.4, duration: 1 }}
          className="absolute inset-x-4 top-24 md:inset-x-10 md:top-28 z-20 flex justify-between text-[10px] md:text-[11px] font-semibold tracking-[0.2em] tabular-nums pointer-events-none"
        >
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#D19C57]" /> ABERTURA <span className="text-[#D19C57] text-sm md:text-base tracking-[0.1em]">{stop}</span>
          </span>
          <span>
            {String(index + 1).padStart(2, '0')}/{String(list.length).padStart(2, '0')}
          </span>
        </motion.div>

        {/* logo, slogan e botão (somem conforme o diafragma abre) */}
        <motion.div style={{ opacity: titleOpacity }} className="relative z-30 h-full container mx-auto px-4 flex flex-col items-center justify-center pointer-events-none">
          <HeroTitle
            delay={delay}
            go={go}
            px={px}
            py={py}
            hint={
              <>
                <span className="hidden md:inline">Role para abrir o diafragma · clique para disparar</span>
                <span className="md:hidden">Role para abrir · toque para disparar</span>
              </>
            }
          />
        </motion.div>

        <motion.div aria-hidden style={{ opacity: infoOpacity }} className="absolute inset-0 z-20 pointer-events-none bg-[linear-gradient(to_top,rgba(0,0,0,0.65),transparent_35%),linear-gradient(to_bottom,rgba(0,0,0,0.45),transparent_25%)]" />
        {/* com o diafragma todo aberto, aparece o projeto */}
        <motion.div style={{ opacity: infoOpacity }} className="absolute z-30 inset-x-4 bottom-8 md:inset-x-10 md:bottom-10 flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          <AnimatePresence mode="wait">
            <motion.p
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="font-classic italic font-light text-4xl md:text-6xl drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]"
            >
              {photo?.title}
            </motion.p>
          </AnimatePresence>
          {photo?.slug && (
            <Link
              href={`/projeto/${photo.slug}`}
              data-cursor="Ver"
              className="self-start md:self-auto text-[10px] md:text-[11px] font-bold tracking-[0.3em] uppercase border border-[#F8F6E5]/70 rounded-full px-6 py-3 hover:bg-[#F8F6E5] hover:text-[#14250A] transition-colors backdrop-blur-sm bg-black/20"
            >
              Ver projeto →
            </Link>
          )}
        </motion.div>
      </div>
    </section>
  );
}

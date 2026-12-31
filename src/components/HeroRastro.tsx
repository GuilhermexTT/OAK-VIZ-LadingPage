'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import { usePointer } from '@/components/fx/usePointer';
import Magnetic from '@/components/fx/Magnetic';
import OakLogo from '@/components/fx/OakLogo';
import { INTRO_SECONDS, introWillPlay } from '@/components/fx/intro';
import type { HeroPhoto } from '@/components/Hero';

const fallbackPhotos: HeroPhoto[] = [
  { title: 'Casamento', imageUrl: '/identidade-visual/Casamento.jpg' },
  { title: 'Corporativo', imageUrl: '/identidade-visual/corporativo.jpg' },
];

type Drop = { id: number; x: number; y: number; i: number; r: number };

/**
 * Abertura "rastro de fotos": ao mexer o mouse (ou arrastar o dedo), as fotos dos projetos
 * vão aparecendo pelo caminho, uma depois da outra, e somem logo depois.
 * Sem ninguém mexendo, o rastro desenha sozinho um caminho em volta do logo.
 */
export default function HeroRastro({ photos = [] }: { photos?: HeroPhoto[] }) {
  const ref = useRef<HTMLElement>(null);
  const list = (photos.length ? photos : fallbackPhotos).filter((p) => p.imageUrl);
  const [drops, setDrops] = useState<Drop[]>([]);
  const state = useRef({ lastX: -999, lastY: -999, n: 0, lastInput: 0 });
  const { x: px, y: py } = usePointer();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const [d] = useState(() => (introWillPlay() ? INTRO_SECONDS - 0.4 : 0));

  useEffect(() => {
    const el = ref.current;
    if (!el || list.length === 0) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const small = window.innerWidth < 768;
    const gap = small ? 70 : 110;
    const photosLen = list.length;

    const add = (x: number, y: number) => {
      const s = state.current;
      if (Math.hypot(x - s.lastX, y - s.lastY) < gap) return;
      s.lastX = x;
      s.lastY = y;
      const id = ++s.n;
      setDrops((list) => [...list.slice(-9), { id, x, y, i: id % Math.max(1, photosLen), r: Math.random() * 16 - 8 }]);
      setTimeout(() => setDrops((list) => list.filter((p) => p.id !== id)), 1400);
    };

    const fromClient = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      if (cy < r.top || cy > r.bottom) return;
      state.current.lastInput = performance.now();
      add(cx - r.left, cy - r.top);
    };
    const onMove = (e: PointerEvent) => fromClient(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => e.touches[0] && fromClient(e.touches[0].clientX, e.touches[0].clientY);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });

    // Caminho automático (uma volta em torno do logo) quando ninguém mexe.
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      if (performance.now() - state.current.lastInput > 2500 && t - t0 > (d + 1.2) * 1000) {
        const s = (t - t0) / 1000;
        const w = el.clientWidth;
        const h = el.clientHeight;
        add(w / 2 + Math.cos(s * 0.8) * w * 0.4, h / 2 + Math.sin(s * 0.8) * h * 0.36);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchmove', onTouch);
      cancelAnimationFrame(raf);
    };
  }, [list.length, d]);

  const slogan = 'A imagem fala antes de tudo'.split(' ');

  return (
    <section ref={ref} className="relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-[#F8F6E5]">
      <div aria-hidden className="hero-grain absolute inset-0 pointer-events-none opacity-[0.06] mix-blend-multiply" />

      {/* Rastro de fotos */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <AnimatePresence>
          {drops.map((p) => {
            const photo = list[p.i];
            return (
              <motion.div
                key={p.id}
                className="absolute w-[34vw] max-w-[150px] md:max-w-none md:w-[15vw] aspect-[4/5] -translate-x-1/2 -translate-y-1/2 rounded-lg md:rounded-xl overflow-hidden shadow-[0_25px_50px_-12px_rgba(27,15,3,0.45)]"
                style={{ left: p.x, top: p.y }}
                initial={{ opacity: 0, scale: 0.5, rotate: p.r - 10 }}
                animate={{ opacity: 1, scale: 1, rotate: p.r }}
                exit={{ opacity: 0, scale: 0.85, y: 40, transition: { duration: 0.6 } }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <Image src={getOptimizedCloudinaryUrl(photo.imageUrl, 500)} alt="" fill sizes="(max-width: 768px) 34vw, 15vw" className="object-cover" />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Conteúdo central, por cima do rastro */}
      <motion.div style={{ opacity: contentOpacity, y: contentY }} className="rastro-legivel relative z-20 h-full container mx-auto px-4 flex flex-col items-center justify-center pointer-events-none">
        <h1 className="w-[80%] max-w-[480px] md:max-w-[640px] lg:max-w-[760px] mb-6 md:mb-8 text-[#14250A]">
          <OakLogo className="w-full h-auto" px={px} py={py} delay={d} title="Oak Viz" />
        </h1>
        <p className="font-classic text-2xl md:text-3xl lg:text-5xl italic font-light text-marrom-escuro-1/85 tracking-[0.04em] text-center mb-10 md:mb-12 flex flex-wrap justify-center gap-x-[0.3em]">
          {slogan.map((w, i) => (
            <span key={i} className="overflow-hidden inline-block pb-1">
              <motion.span
                className="inline-block"
                initial={{ y: '110%' }}
                animate={{ y: 0 }}
                transition={{ duration: 1, delay: d + 0.9 + i * 0.09, ease: [0.16, 1, 0.3, 1] }}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: d + 1.4 }} className="pointer-events-auto">
          <Magnetic>
            <a
              href="#portfolio"
              className="group relative inline-flex items-center overflow-hidden bg-[#D19C57] text-branco-creme-1 px-10 md:px-12 py-3.5 md:py-4.5 rounded-full text-[10px] md:text-[11px] font-bold tracking-[0.3em] uppercase shadow-2xl shadow-[#D19C57]/30 force-light-button"
            >
              <span aria-hidden className="absolute inset-0 rounded-full bg-[#14250A] translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" />
              <span className="relative">VER PORTIFÓLIO</span>
            </a>
          </Magnetic>
        </motion.div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: d + 2, duration: 1 }}
          className="mt-8 text-[10px] uppercase tracking-[0.3em] text-marrom-escuro-1/50 font-bold"
        >
          <span className="hidden md:inline">Mexa o mouse</span>
          <span className="md:hidden">Arraste o dedo</span>
        </motion.p>
        <motion.a href="#portfolio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: d + 2, duration: 1 }} className="mt-6 pointer-events-auto" aria-label="Descubra">
          <motion.span className="block" animate={{ y: [0, 8, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
            <ChevronDown className="w-5 h-5 text-marrom-escuro-1" strokeWidth={1.5} />
          </motion.span>
        </motion.a>
      </motion.div>
      <style jsx global>{`
        /* halo creme para o logo e o texto continuarem legíveis quando uma foto passa por baixo */
        .rastro-legivel h1,
        .rastro-legivel p {
          filter: drop-shadow(0 0 1px #f8f6e5) drop-shadow(0 0 2px #f8f6e5) drop-shadow(0 0 10px rgba(248, 246, 229, 0.9));
        }
        .hero-grain {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
        }
      `}</style>
    </section>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useMotionTemplate, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import { usePointer } from '@/components/fx/usePointer';
import Magnetic from '@/components/fx/Magnetic';
import OakLogo from '@/components/fx/OakLogo';
import ModeDial, { type DialMode } from '@/components/fx/ModeDial';
import { INTRO_SECONDS, INTRO_START_EVENT, introWillPlay } from '@/components/fx/intro';

export type HeroPhoto = {
  title?: string;
  slug?: string;
  imageUrl: string;
  category?: string;
  /** Algumas fotos da galeria do projeto (usadas pelas versões que mostram mais de uma foto). */
  frames?: string[];
};

const fallbackPhotos: HeroPhoto[] = [
  { title: 'Casamento', imageUrl: '/identidade-visual/Casamento.jpg' },
  { title: 'Corporativo', imageUrl: '/identidade-visual/corporativo.jpg' },
];

// Modos do disco, na ordem em que aparecem (o do meio começa escolhido).
const MODES: DialMode[] = [
  { key: 'casamento', label: 'Casamento' },
  { key: 'corporativo', label: 'Corporativo' },
  { key: 'imobiliario', label: 'Imobiliário' },
];

// Valores de exposição que o visor mostra (mudam conforme o mouse anda).
const SHUTTERS = ['1/60', '1/125', '1/250', '1/500', '1/1000'];
const APERTURES = ['f/1.8', 'f/2.8', 'f/4', 'f/5.6', 'f/8'];
const ISOS = ['100', '200', '400', '800', '1600'];
const pick = (list: string[], v: number) => list[Math.min(list.length - 1, Math.max(0, Math.round(((v + 1) / 2) * (list.length - 1))))];

/**
 * Abertura "visor da câmera": a foto ocupa a tela como se você olhasse pelo visor.
 * Só fica nítido onde o ponto de foco está (segue o mouse ou o dedo); o resto fica desfocado.
 * Clicar ou tocar dispara a câmera: flash, contador de fotos sobe e a próxima foto entra.
 */
export default function HeroVisor({ photos = [] }: { photos?: HeroPhoto[] }) {
  const ref = useRef<HTMLElement>(null);
  const all = (photos.length ? photos : fallbackPhotos).filter((p) => p.imageUrl);
  // Só entram no disco os tipos de trabalho que têm fotos.
  const modes = MODES.filter((m) => all.some((p) => p.category === m.key));
  const [mode, setMode] = useState(() => Math.max(0, modes.findIndex((m) => m.key === 'corporativo')));
  const modeKey = modes[mode]?.key;
  // Fotos do modo escolhido: a capa e algumas fotos da galeria de cada projeto.
  const list: HeroPhoto[] = (() => {
    const inMode = modes.length ? all.filter((p) => p.category === modeKey) : all;
    const out: HeroPhoto[] = [];
    const max = Math.max(0, ...inMode.map((p) => p.frames?.length ?? 0));
    for (let k = -1; k < max; k++)
      for (const p of inMode) {
        const url = k < 0 ? p.imageUrl : p.frames?.[k];
        if (url) out.push({ ...p, imageUrl: url });
      }
    return out.length ? out : all;
  })();
  const [index, setIndex] = useState(0);
  const [shots, setShots] = useState(1);
  const [flash, setFlash] = useState(0);
  const [locked, setLocked] = useState(false);
  const [exposure, setExposure] = useState({ s: '1/250', f: 'f/2.8', iso: '400' });
  const lastShot = useRef(0);

  const { x: px, y: py } = usePointer();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  // Na primeira visita, o conteúdo espera a abertura começar (ela espera o clique da pessoa, que libera o som).
  const [plays] = useState(introWillPlay);
  const [go, setGo] = useState(!plays);
  useEffect(() => {
    if (go) return;
    const start = () => setGo(true);
    if ((window as unknown as { __oakIntroStarted?: boolean }).__oakIntroStarted) start();
    window.addEventListener(INTRO_START_EVENT, start);
    return () => window.removeEventListener(INTRO_START_EVENT, start);
  }, [go]);
  const d = !plays ? 0 : go ? INTRO_SECONDS - 0.4 : 999;

  // Ponto de foco em % da tela
  const fx = useTransform(px, [-1, 1], [8, 92]);
  const fy = useTransform(py, [-1, 1], [12, 88]);
  const fxp = useTransform(fx, (v) => `${v}%`);
  const fyp = useTransform(fy, (v) => `${v}%`);
  const mask = useMotionTemplate`radial-gradient(circle at ${fxp} ${fyp}, #000 0, #000 170px, transparent 360px)`;

  useMotionValueEvent(px, 'change', (v) => {
    const s = pick(SHUTTERS, v);
    const f = pick(APERTURES, -v);
    setExposure((e) => (e.s === s && e.f === f ? e : { ...e, s, f }));
  });
  useMotionValueEvent(py, 'change', (v) => {
    const iso = pick(ISOS, v);
    setExposure((e) => (e.iso === iso ? e : { ...e, iso }));
  });

  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const photoScale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);

  const shoot = useCallback(() => {
    if (list.length === 0) return;
    lastShot.current = performance.now();
    setLocked(true);
    setTimeout(() => {
      setFlash((n) => n + 1);
      setShots((n) => n + 1);
      setIndex((i) => (i + 1) % list.length);
      setLocked(false);
    }, 180);
  }, [list.length]);

  // Dispara sozinha de tempos em tempos, se ninguém clicar.
  useEffect(() => {
    const t = setInterval(() => {
      if (performance.now() - lastShot.current > 6500) shoot();
    }, 1000);
    return () => clearInterval(t);
  }, [shoot]);

  const changeMode = (i: number) => {
    if (i === mode) return;
    lastShot.current = performance.now();
    setMode(i);
    setIndex(0);
    setFlash((n) => n + 1);
    setShots((n) => n + 1);
  };

  const onClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button, [data-dial]')) return;
    shoot();
  };

  const photo = list[index % list.length];
  const src = photo ? getOptimizedCloudinaryUrl(photo.imageUrl, 1920) : '';
  const counter = String(shots).padStart(4, '0');
  const slogan = 'A imagem fala antes de tudo'.split(' ');

  return (
    <section
      ref={ref}
      onClick={onClick}
      data-cursor="hide"
      className="relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-[#0b1405] text-[#F8F6E5] select-none"
    >
      {/* Foto: camada desfocada por baixo, camada nítida só no ponto de foco */}
      <motion.div className="absolute inset-0" style={{ scale: photoScale }}>
        <AnimatePresence initial={false}>
          <motion.div
            key={`${modeKey}-${index}`}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            <Image src={src} alt={photo?.title ?? 'Foto Oak Viz'} fill priority sizes="100vw" className="object-cover blur-[14px] scale-105 brightness-[0.5]" />
            <motion.div className="absolute inset-0" style={{ WebkitMaskImage: mask, maskImage: mask }}>
              <Image src={src} alt="" fill sizes="100vw" className="object-cover brightness-[0.8]" />
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(11,20,5,0.15),rgba(11,20,5,0.75))]" />

      {/* Flash do disparo */}
      <AnimatePresence>
        {flash > 0 && (
          <motion.div
            key={flash}
            aria-hidden
            className="absolute inset-0 z-30 bg-[#F8F6E5] pointer-events-none"
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>

      {/* Ponto de foco */}
      <motion.div
        aria-hidden
        className="absolute z-20 w-16 h-16 md:w-20 md:h-20 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{ left: fxp, top: fyp }}
        animate={{ scale: locked ? 0.8 : 1 }}
        transition={{ type: 'spring', stiffness: 500, damping: 20 }}
      >
        {['top-0 left-0 border-t-2 border-l-2', 'top-0 right-0 border-t-2 border-r-2', 'bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-b-2 border-r-2'].map((c) => (
          <span key={c} className={`absolute w-4 h-4 ${c} ${locked ? 'border-[#D19C57]' : 'border-[#F8F6E5]/90'} transition-colors`} />
        ))}
        <span className={`absolute left-1/2 top-1/2 w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${locked ? 'bg-[#D19C57]' : 'bg-[#F8F6E5]/70'}`} />
      </motion.div>

      {/* Moldura do visor */}
      <motion.div
        key={go ? 'go' : 'wait'}
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: d + 0.2 }}
        className="absolute inset-4 top-24 md:inset-10 md:top-28 z-10 pointer-events-none text-[10px] md:text-[11px] font-semibold tracking-[0.2em] tabular-nums"
      >
        {['top-0 left-0 border-t border-l', 'top-0 right-0 border-t border-r', 'bottom-0 left-0 border-b border-l', 'bottom-0 right-0 border-b border-r'].map((c) => (
          <span key={c} className={`absolute w-8 h-8 md:w-12 md:h-12 ${c} border-[#F8F6E5]/70`} />
        ))}
        <div className="absolute top-3 left-4 md:top-4 md:left-6 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#D19C57] animate-pulse" /> {modes[mode] ? `MODO ${modes[mode].label.toUpperCase()}` : 'AF-C · RAW'}
        </div>
        <div className="absolute top-3 right-4 md:top-4 md:right-6 flex items-center gap-2">
          <span>{counter}</span>
          <span className="inline-flex items-center gap-[2px] border border-[#F8F6E5]/70 rounded-[2px] p-[2px]">
            <span className="w-1.5 h-2 bg-[#F8F6E5]/80" />
            <span className="w-1.5 h-2 bg-[#F8F6E5]/80" />
            <span className="w-1.5 h-2 bg-[#F8F6E5]/80" />
          </span>
        </div>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 md:bottom-4 flex items-center gap-4 md:gap-8 whitespace-nowrap">
          <span>{exposure.s}</span>
          <span>{exposure.f}</span>
          <span>ISO {exposure.iso}</span>
          <span className="hidden md:inline">±0.0</span>
        </div>
        {/* Nome do projeto que está no visor */}
        <AnimatePresence initial={false}>
          <motion.div
            key={`${modeKey}-${index}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
            className="absolute bottom-10 left-4 md:bottom-4 md:left-6 pointer-events-auto normal-case tracking-[0.15em]"
          >
            {photo?.slug ? (
              <Link href={`/projeto/${photo.slug}`} data-cursor="Ver" className="hover:text-[#D19C57] transition-colors">
                {photo.title} →
              </Link>
            ) : (
              <span>{photo?.title}</span>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Disco de modos (computador): canto de baixo, à direita */}
      {modes.length > 1 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: go ? 1 : 0, y: go ? 0 : 20 }}
          transition={{ duration: 1, delay: d + 1.8 }}
          className="hidden md:block absolute z-30 right-14 bottom-16"
        >
          <ModeDial modes={modes} value={mode} onChange={changeMode} />
        </motion.div>
      )}

      {/* Conteúdo central */}
      <motion.div key={go ? 'go' : 'wait'} style={{ opacity: contentOpacity }} className="relative z-20 h-full container mx-auto px-4 pt-14 md:pt-0 flex flex-col items-center justify-center pointer-events-none">
        <h1 className="w-[66%] md:w-[78%] max-w-[460px] md:max-w-[600px] lg:max-w-[680px] mb-6 md:mb-8 text-[#F8F6E5] drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
          <OakLogo className="w-full h-auto" px={px} py={py} delay={d} title="Oak Viz" />
        </h1>
        <p className="font-classic text-2xl md:text-3xl lg:text-5xl italic font-light text-[#F8F6E5]/90 tracking-[0.04em] text-center mb-7 md:mb-12 flex flex-wrap justify-center gap-x-[0.3em]">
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
              className="group relative inline-flex items-center overflow-hidden bg-[#D19C57] text-branco-creme-1 px-10 md:px-12 py-3.5 md:py-4.5 rounded-full text-[10px] md:text-[11px] font-bold tracking-[0.3em] uppercase shadow-2xl shadow-black/30 force-light-button"
            >
              <span aria-hidden className="absolute inset-0 rounded-full bg-[#14250A] translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" />
              <span className="relative">VER PORTIFÓLIO</span>
            </a>
          </Magnetic>
        </motion.div>
        {modes.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: d + 1.8 }}
            className="md:hidden mt-5 pointer-events-auto"
          >
            <ModeDial modes={modes} value={mode} onChange={changeMode} />
          </motion.div>
        )}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: d + 2, duration: 1 }}
          className="hidden md:block mt-8 text-[10px] uppercase tracking-[0.3em] text-[#F8F6E5]/60 font-bold"
        >
          <span className="hidden md:inline">Clique para fotografar</span>
          <span className="md:hidden">Toque para fotografar</span>
        </motion.p>
        <motion.a
          href="#portfolio"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: d + 2, duration: 1 }}
          className="hidden md:block mt-6 pointer-events-auto"
          aria-label="Descubra"
        >
          <motion.span className="block" animate={{ y: [0, 8, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
            <ChevronDown className="w-5 h-5 text-[#F8F6E5]/80" strokeWidth={1.5} />
          </motion.span>
        </motion.a>
      </motion.div>
    </section>
  );
}

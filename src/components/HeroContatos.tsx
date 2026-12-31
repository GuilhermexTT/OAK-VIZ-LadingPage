'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import { usePointer } from '@/components/fx/usePointer';
import { useIntroDelay } from '@/components/fx/useIntroDelay';
import HeroTitle from '@/components/fx/HeroTitle';
import Link from 'next/link';
import type { HeroPhoto } from '@/components/HeroVisor';

type Frame = { src: string; title?: string; slug?: string; n: number };

const ROWS = 4;
const PER_ROW = 9;
const MARKER = '#E0482B';

/** Círculo "feito à mão" com lápis dermatográfico, como o fotógrafo marca a escolhida na folha de contatos. */
function GreaseCircle({ seed }: { seed: number }) {
  const r = (a: number) => (Math.sin(seed * 12.9898 + a * 78.233) * 43758.5453) % 1;
  const j = (k: number) => 3 * r(k);
  const d = `M ${50 + j(1)} ${4 + j(2)} C ${78 + j(3)} ${2 + j(4)}, ${99 + j(5)} ${22 + j(6)}, ${98 + j(7)} ${50 + j(8)} C ${97 + j(9)} ${78 + j(10)}, ${76 + j(11)} ${98 + j(12)}, ${49 + j(13)} ${96 + j(14)} C ${22 + j(15)} ${95 + j(16)}, ${1 + j(17)} ${76 + j(18)}, ${3 + j(19)} ${49 + j(20)} C ${4 + j(21)} ${20 + j(22)}, ${26 + j(23)} ${3 + j(24)}, ${62 + j(25)} ${8 + j(26)}`;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute -inset-[9%] w-[118%] h-[118%] pointer-events-none z-20 overflow-visible" aria-hidden>
      <motion.path
        d={d}
        fill="none"
        stroke={MARKER}
        strokeWidth={2.6}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        style={{ filter: 'drop-shadow(0 0 1px rgba(224,72,43,0.6))' }}
        initial={{ pathLength: 0, opacity: 0.9 }}
        animate={{ pathLength: 1, opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }}
      />
    </svg>
  );
}

function Sprockets() {
  return (
    <div aria-hidden className="flex justify-between px-1.5 gap-1.5">
      {Array.from({ length: 8 }).map((_, i) => (
        <span key={i} className="w-[7px] h-[5px] md:w-[10px] md:h-[7px] rounded-[1.5px] bg-[#0b0a08]" />
      ))}
    </div>
  );
}

/**
 * Abertura "Folha de contatos": as fotos aparecem como tiras de filme numa folha de contatos.
 * As tiras correm devagar e seguem o mouse; o quadro embaixo do mouse (ou tocado) ganha luz
 * e um círculo de lápis vermelho, como o fotógrafo marca a foto escolhida. Clicar abre o projeto.
 */
export default function HeroContatos({ photos = [] }: { photos?: HeroPhoto[] }) {
  const ref = useRef<HTMLElement>(null);
  const { delay, go } = useIntroDelay();
  const { x: px, y: py } = usePointer();
  const [marked, setMarked] = useState<string | null>(null);
  const lastInput = useRef(0);

  const frames = useMemo(() => {
    const list: Frame[] = [];
    const src = photos.filter((p) => p.imageUrl);
    // intercala capa e fotos da galeria de cada projeto
    const maxExtra = Math.max(0, ...src.map((p) => p.frames?.length ?? 0));
    for (let k = -1; k < maxExtra; k++) {
      for (const p of src) {
        const url = k < 0 ? p.imageUrl : p.frames?.[k];
        if (url) list.push({ src: url, title: p.title, slug: p.slug, n: 0 });
      }
    }
    return list.map((f, i) => ({ ...f, n: i + 1 }));
  }, [photos]);

  const rows = useMemo(() => {
    if (!frames.length) return [];
    return Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: PER_ROW }, (_, i) => frames[(r * PER_ROW + i * 3 + r) % frames.length]),
    );
  }, [frames]);

  // No celular (ou sem mexer o mouse), a marcação passeia sozinha pelos quadros.
  useEffect(() => {
    const t = setInterval(() => {
      if (performance.now() - lastInput.current < 4000 || !rows.length) return;
      const r = Math.floor(Math.random() * ROWS);
      const i = 1 + Math.floor(Math.random() * (PER_ROW - 2));
      setMarked(`${r}-${i}-a`);
    }, 2600);
    return () => clearInterval(t);
  }, [rows.length]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const fade = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const sheetY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const drift = [useTransform(px, [-1, 1], [50, -50]), useTransform(px, [-1, 1], [-80, 80]), useTransform(px, [-1, 1], [65, -65]), useTransform(px, [-1, 1], [-40, 40])];
  const tiltY = useTransform(py, [-1, 1], [-14, 14]);

  const markedFrame = (() => {
    if (!marked) return null;
    const [r, i] = marked.split('-').map(Number);
    return rows[r]?.[i] ?? null;
  })();

  return (
    <section ref={ref} className="relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-[#16130f] text-[#F8F6E5] select-none">
      {/* textura do papel fotográfico */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#2a241c_0%,#16130f_70%)]" />

      <motion.div className="absolute inset-x-0 top-[9%] md:top-[6%] bottom-0 flex flex-col justify-around md:justify-evenly" style={{ y: sheetY }}>
        {rows.map((row, r) => (
          <motion.div
            key={r}
            className="relative"
            style={{ x: drift[r], y: tiltY, rotate: r % 2 ? 0.6 : -0.5 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: go ? 1 : 0 }}
            transition={{ duration: 1.2, delay: delay + r * 0.12, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div
              className="flex w-max"
              animate={{ x: r % 2 ? ['-50%', '0%'] : ['0%', '-50%'] }}
              transition={{ duration: 120 + r * 18, ease: 'linear', repeat: Infinity }}
            >
              {[0, 1].map((copy) => (
                <div key={copy} className="flex bg-[#2b2118] shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
                  {row.map((f, i) => {
                    const id = `${r}-${i}-${copy ? 'b' : 'a'}`;
                    const on = marked === id;
                    const frameNo = ((f.n + r * 7) % 36) + 1;
                    return (
                      <div key={id} className="flex flex-col py-1 md:py-1.5 border-r border-[#0b0a08]/60">
                        <Sprockets />
                        <div className="flex items-center justify-between px-2 text-[7px] md:text-[9px] font-bold tracking-[0.15em] text-[#E9A23B]/85 tabular-nums h-3 md:h-4">
                          <span>▸ {frameNo}</span>
                          <span className="opacity-70">OAK VIZ 400</span>
                          <span>{frameNo}A</span>
                        </div>
                        <Link
                          href={f.slug ? `/projeto/${f.slug}` : '#portfolio'}
                          data-cursor="Ver"
                          onPointerEnter={(e) => {
                            if (e.pointerType === 'mouse') {
                              lastInput.current = performance.now();
                              setMarked(id);
                            }
                          }}
                          onClick={(e) => {
                            // no toque: o primeiro toque marca, o segundo abre o projeto
                            lastInput.current = performance.now();
                            if (!on && window.matchMedia('(pointer: coarse)').matches) {
                              e.preventDefault();
                              setMarked(id);
                            }
                          }}
                          className="relative block mx-1.5 my-0.5 w-[34vw] md:w-[17vw] lg:w-[14vw] aspect-[3/2]"
                        >
                          <span className="absolute inset-0 overflow-hidden bg-black">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getOptimizedCloudinaryUrl(f.src, 600)}
                              alt={f.title ?? ''}
                              loading={r < 2 ? 'eager' : 'lazy'}
                              draggable={false}
                              className={`w-full h-full object-cover transition-[filter,transform] duration-500 ${on ? 'brightness-110 saturate-100 scale-[1.04]' : 'brightness-[0.45] saturate-[0.6] contrast-[1.05]'}`}
                            />
                          </span>
                          {on && <GreaseCircle seed={r * 10 + i} />}
                        </Link>
                        <div className="h-1.5 md:h-2" />
                        <Sprockets />
                      </div>
                    );
                  })}
                </div>
              ))}
            </motion.div>
          </motion.div>
        ))}
      </motion.div>

      {/* vinheta para dar leitura ao logo */}
      <div aria-hidden className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_55%_45%_at_50%_50%,rgba(14,11,8,0.88)_0%,rgba(14,11,8,0.55)_55%,transparent_100%)]" />

      <motion.div style={{ opacity: fade }} className="relative z-30 h-full container mx-auto px-4 flex flex-col items-center justify-center pointer-events-none">
        <HeroTitle
          delay={delay}
          go={go}
          px={px}
          py={py}
          hint={
            <>
              <span className="hidden md:inline">Passe o mouse e escolha uma foto</span>
              <span className="md:hidden">Toque numa foto para marcar</span>
            </>
          }
        />
      </motion.div>

      {/* nota do lápis com o projeto marcado */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: go ? 1 : 0 }}
        transition={{ delay: delay + 2.2 }}
        className="absolute z-30 bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-8 md:bottom-7 pointer-events-none whitespace-nowrap"
      >
        <span className="font-classic italic text-xl md:text-2xl" style={{ color: MARKER }}>
          {markedFrame ? `✓ ${markedFrame.title ?? ''}` : '\u00a0'}
        </span>
      </motion.div>
    </section>
  );
}

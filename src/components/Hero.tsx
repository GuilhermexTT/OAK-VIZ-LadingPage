'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { motion, useScroll, useTransform, useMotionTemplate, type MotionValue } from 'framer-motion';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import { usePointer } from '@/components/fx/usePointer';
import Magnetic from '@/components/fx/Magnetic';
import OakLogo from '@/components/fx/OakLogo';
import { INTRO_SECONDS, introWillPlay } from "@/components/fx/intro";

export type HeroPhoto = {
  title?: string;
  slug?: string;
  imageUrl: string;
};

// Fotos de reserva, caso o Sanity não devolva projetos.
const fallbackPhotos: HeroPhoto[] = [
  { title: 'Casamento', imageUrl: '/identidade-visual/Casamento.jpg' },
  { title: 'Corporativo', imageUrl: '/identidade-visual/corporativo.jpg' },
  { title: 'Oak Viz', imageUrl: '/identidade-visual/Capa.jpg' },
  { title: 'Oak Viz', imageUrl: '/identidade-visual/Rodape.jpg' },
];

/**
 * Posição de cada foto flutuante (em % da tela), largura, profundidade e inclinação.
 * Profundidade maior = a foto anda mais com o mouse e parece mais perto.
 * "mobile" define onde a foto fica no celular (null = escondida no celular).
 */
const slots = [
  { left: 6, top: 18, w: 15, depth: 1.0, rot: -8, mobile: { left: 5, top: 12, w: 22 } },
  { left: 22, top: 66, w: 12, depth: 0.55, rot: 5, mobile: { left: 6, top: 77, w: 26 } },
  { left: 76, top: 14, w: 13, depth: 0.7, rot: 7, mobile: { left: 72, top: 12.5, w: 22 } },
  { left: 82, top: 58, w: 15, depth: 1.15, rot: -5, mobile: { left: 66, top: 76, w: 28 } },
  { left: 3, top: 56, w: 10, depth: 0.35, rot: 10, mobile: null },
  { left: 63, top: 74, w: 10, depth: 0.4, rot: -10, mobile: null },
  { left: 44, top: 79, w: 8, depth: 0.3, rot: 3, mobile: { left: 40, top: 12, w: 18 } },
  { left: 90, top: 34, w: 8, depth: 0.25, rot: -3, mobile: null },
];

function FloatingPhoto({
  photo,
  slot,
  index,
  px,
  py,
  spread,
  delay,
}: {
  photo: HeroPhoto;
  slot: (typeof slots)[number];
  index: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  spread: MotionValue<number>;
  delay: number;
}) {
  const range = 60 * slot.depth;
  const x = useTransform(px, (v) => v * range);
  const y = useTransform(py, (v) => v * range);
  const rotateY = useTransform(px, (v) => v * 12 * slot.depth);
  const rotateX = useTransform(py, (v) => -v * 12 * slot.depth);

  // Ao rolar a página, as fotos se afastam do centro e somem.
  const dirX = slot.left + slot.w / 2 < 50 ? -1 : 1;
  const dirY = slot.top < 45 ? -1 : 1;
  const sx = useTransform(spread, (s) => s * dirX * 220 * (0.6 + slot.depth));
  const sy = useTransform(spread, (s) => s * dirY * 160 * (0.6 + slot.depth));
  const scrollOpacity = useTransform(spread, [0, 0.8], [1, 0]);

  const style = {
    '--l': `${slot.left}%`,
    '--t': `${slot.top}%`,
    '--w': `${slot.w}vw`,
    '--ml': `${slot.mobile?.left ?? 0}%`,
    '--mt': `${slot.mobile?.top ?? 0}%`,
    '--mw': `${slot.mobile?.w ?? 0}vw`,
    zIndex: Math.round(slot.depth * 10),
  } as React.CSSProperties;

  const card = (
    <motion.div
      initial={{ opacity: 0, scale: 0.6, y: 80 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 1.4, delay: delay + 0.3 + index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ scale: 1.08, rotate: 0, zIndex: 30 }}
      style={{ rotate: slot.rot }}
      className="relative w-full aspect-[4/5] rounded-xl md:rounded-2xl overflow-hidden shadow-[0_25px_50px_-12px_rgba(27,15,3,0.45)] ring-1 ring-white/40 bg-[#e9e4cf]"
    >
      <Image
        src={getOptimizedCloudinaryUrl(photo.imageUrl, 500)}
        alt={photo.title ?? 'Foto Oak Viz'}
        fill
        sizes="(max-width: 768px) 32vw, 15vw"
        className="object-cover"
        priority={index < 4}
      />
    </motion.div>
  );

  return (
    <motion.div
      className={`hero-photo absolute ${slot.mobile ? '' : 'hidden md:block'}`}
      style={{ ...style, x: sx, y: sy, opacity: scrollOpacity }}
    >
      <motion.div style={{ x, y, rotateX, rotateY, transformPerspective: 800 }}>
        {/* Balanço suave contínuo, cada foto num ritmo diferente */}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 5 + (index % 3), repeat: Infinity, ease: 'easeInOut', delay: index * 0.4 }}
        >
          {photo.slug ? (
            <Link href={`/projeto/${photo.slug}`} data-cursor="Ver" aria-label={photo.title} className="block">
              {card}
            </Link>
          ) : (
            card
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export default function Hero({ photos = [] }: { photos?: HeroPhoto[] }) {
  const ref = useRef<HTMLElement>(null);
  const { x: px, y: py } = usePointer();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });

  const list = (photos.length ? photos : fallbackPhotos).filter((p) => p.imageUrl);
  const items = slots.map((slot, i) => ({ slot, photo: list[i % list.length] }));

  // Luz que segue o mouse por cima do fundo creme.
  const lightX = useTransform(px, [-1, 1], ['0%', '100%']);
  const lightY = useTransform(py, [-1, 1], ['0%', '100%']);
  const light = useMotionTemplate`radial-gradient(600px circle at ${lightX} ${lightY}, rgba(248,246,229,0.9), transparent 65%)`;
  const bgX = useTransform(px, (v) => v * -20);
  const bgY = useTransform(py, (v) => v * -20);

  // Na primeira visita, espera a abertura com o logo terminar.
  const [d] = useState(() => (introWillPlay() ? INTRO_SECONDS - 0.4 : 0));

  // Logo e texto andam pouco, no sentido contrário das fotos (dá sensação de profundidade).
  const logoX = useTransform(px, (v) => v * -12);
  const logoY = useTransform(py, (v) => v * -12);
  const contentScale = useTransform(scrollYProgress, [0, 1], [1, 0.85]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 120]);

  const slogan = 'A imagem fala antes de tudo'.split(' ');

  return (
    <section ref={ref} className="relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-[#b8c0ab]">
      {/* Fundo */}
      <motion.div
        className="absolute -inset-[4%] bg-cover bg-center"
        style={{ backgroundImage: "url('/identidade-visual/Capa-fundo-neutro.png')", x: bgX, y: bgY }}
      />
      <div aria-hidden className="absolute inset-0 z-[1] bg-linear-to-b from-branco-creme-1/20 to-branco-creme-1/60" />
      <motion.div aria-hidden className="absolute inset-0 z-[1] mix-blend-soft-light" style={{ background: light }} />
      <div aria-hidden className="hero-grain absolute inset-0 z-[2] pointer-events-none opacity-[0.07] mix-blend-multiply" />

      {/* Fotos flutuantes */}
      <div className="absolute inset-0 z-[3]">
        {items.map(({ slot, photo }, i) => (
          <FloatingPhoto key={i} index={i} slot={slot} photo={photo} px={px} py={py} spread={scrollYProgress} delay={d} />
        ))}
      </div>

      {/* Conteúdo central */}
      <motion.div
        style={{ scale: contentScale, opacity: contentOpacity, y: contentY }}
        className="relative z-20 h-full container mx-auto px-4 flex flex-col items-center justify-center pointer-events-none"
      >
        <motion.div style={{ x: logoX, y: logoY }} className="flex flex-col items-center">
          {/* Logo animado: a lente segue o mouse (ou a inclinação do celular) */}
          <h1 className="w-[80%] max-w-[480px] md:max-w-[620px] lg:max-w-[720px] mb-6 md:mb-8 text-[#F8F6E5] drop-shadow-[0_20px_30px_rgba(27,15,3,0.25)]">
            <OakLogo className="w-full h-auto" px={px} py={py} delay={d} title="Oak Viz" />
          </h1>

          {/* Slogan revelado palavra por palavra */}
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
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: d + 1.4 }}
          className="pointer-events-auto"
        >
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

        <motion.a
          href="#portfolio"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: d + 1.9, duration: 1 }}
          className="mt-14 cursor-pointer flex flex-col items-center gap-2 pointer-events-auto group"
        >
          <span className="text-[10px] uppercase tracking-[0.3em] text-marrom-escuro-1/60 font-bold group-hover:text-marrom-claro-2 transition-colors">
            Descubra
          </span>
          <motion.span animate={{ y: [0, 8, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
            <ChevronDown className="w-5 h-5 text-marrom-escuro-1 group-hover:text-marrom-claro-2 transition-colors" strokeWidth={1.5} />
          </motion.span>
        </motion.a>
      </motion.div>

      <style jsx global>{`
        .hero-photo {
          left: var(--ml);
          top: var(--mt);
          width: var(--mw);
        }
        @media (min-width: 768px) {
          .hero-photo {
            left: var(--l);
            top: var(--t);
            width: var(--w);
          }
        }
        .hero-grain {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
        }
      `}</style>
    </section>
  );
}

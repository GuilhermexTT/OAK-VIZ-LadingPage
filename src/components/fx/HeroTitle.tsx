'use client';

import { motion, type MotionValue } from 'framer-motion';
import Magnetic from '@/components/fx/Magnetic';
import OakLogo from '@/components/fx/OakLogo';

/** Logo, slogan e botão do Hero, com a mesma entrada em todas as versões. */
export default function HeroTitle({
  delay,
  go,
  px,
  py,
  hint,
  className = '',
}: {
  delay: number;
  go: boolean;
  px?: MotionValue<number>;
  py?: MotionValue<number>;
  hint?: React.ReactNode;
  className?: string;
}) {
  const slogan = 'A imagem fala antes de tudo'.split(' ');
  return (
    <div key={go ? 'go' : 'wait'} className={`flex flex-col items-center ${className}`}>
      <h1 className="w-[74%] max-w-[420px] md:max-w-[540px] lg:max-w-[600px] mb-5 md:mb-7 text-[#F8F6E5] drop-shadow-[0_10px_30px_rgba(0,0,0,0.55)]">
        <OakLogo className="w-full h-auto" px={px} py={py} delay={delay} title="Oak Viz" />
      </h1>
      <p className="font-classic text-2xl md:text-3xl lg:text-5xl italic font-light text-[#F8F6E5]/90 tracking-[0.04em] text-center mb-8 md:mb-10 flex flex-wrap justify-center gap-x-[0.3em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.6)]">
        {slogan.map((w, i) => (
          <span key={i} className="overflow-hidden inline-block pb-1">
            <motion.span
              className="inline-block"
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: 1, delay: delay + 0.9 + i * 0.09, ease: [0.16, 1, 0.3, 1] }}
            >
              {w}
            </motion.span>
          </span>
        ))}
      </p>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: delay + 1.4 }} className="pointer-events-auto">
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
      {hint && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 2, duration: 1 }}
          className="mt-7 text-[10px] uppercase tracking-[0.3em] text-[#F8F6E5]/70 font-bold text-center"
        >
          {hint}
        </motion.p>
      )}
    </div>
  );
}

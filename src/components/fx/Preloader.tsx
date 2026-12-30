'use client';

import { motion } from 'framer-motion';
import OakLogo from './OakLogo';
import { INTRO_SECONDS } from './intro';

/**
 * Abertura com o símbolo da Oak Viz: a folha aparece, a lente foca, o visor pisca,
 * um flash de câmera e a cortina sobe revelando o site.
 * Aparece só na primeira visita da sessão. Se o JavaScript falhar, o CSS esconde a cortina sozinho.
 */
export default function Preloader() {
  return (
    <div aria-hidden className="oak-preloader fixed inset-0 z-[10000] pointer-events-none">
      <motion.div
        className="absolute inset-0 bg-[#14250A] flex items-center justify-center"
        initial={{ y: 0 }}
        animate={{ y: '-100%' }}
        transition={{ duration: 0.9, delay: INTRO_SECONDS - 0.6, ease: [0.76, 0, 0.24, 1] }}
        onAnimationComplete={() => {
          try {
            sessionStorage.setItem('oak-intro', '1');
          } catch {}
        }}
      >
        <div className="w-28 md:w-36 text-[#F8F6E5]">
          <OakLogo symbolOnly delay={0.1} />
        </div>
        {/* Flash de câmera */}
        <motion.div
          className="absolute inset-0 bg-[#F8F6E5]"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.9, 0] }}
          transition={{ duration: 0.45, delay: INTRO_SECONDS - 0.85, times: [0, 0.15, 1] }}
        />
      </motion.div>
      <style>{`
        html.seen-intro .oak-preloader { display: none; }
        .oak-preloader { animation: oakPreloaderFailsafe 0s linear ${INTRO_SECONDS + 2}s forwards; }
        @keyframes oakPreloaderFailsafe { to { visibility: hidden; } }
        @media (prefers-reduced-motion: reduce) { .oak-preloader { display: none; } }
      `}</style>
    </div>
  );
}

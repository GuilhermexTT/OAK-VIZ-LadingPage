'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import OakLogo from './OakLogo';
import { INTRO_SECONDS, INTRO_START_EVENT, WAIT_SECONDS } from './intro';
import { createIntroSound } from './introSound';

/** Momento do flash, em segundos depois que o logo começa a focar. */
const FLASH_AT = INTRO_SECONDS - 0.85;

/**
 * Abertura com o símbolo da Oak Viz sobre o laranja da marca.
 * 1. O logo aparece desfocado e convida a tocar ("Toque para ouvir").
 * 2. Com o toque, a abertura começa com som: o logo "respira" o foco como uma lente
 *    (foca, desfoca, foca de novo) com o som do motor do foco e o bip, e o clique do obturador sai junto com o flash.
 *    Sem toque, depois de WAIT_SECONDS a abertura segue sozinha, sem som.
 * 3. A cortina sobe revelando o site.
 * Aparece só na primeira visita da sessão. Se o JavaScript falhar, o CSS esconde a cortina sozinho.
 */
export default function Preloader() {
  const [phase, setPhase] = useState<'wait' | 'play'>('wait');
  const sound = useRef<ReturnType<typeof createIntroSound> | null>(null);

  const started = useRef(false);

  const start = useCallback((withSound: boolean) => {
    if (started.current) return;
    started.current = true;
    if (withSound) {
      sound.current ??= createIntroSound(FLASH_AT);
      if (sound.current.unlock()) sound.current.play();
    }
    (window as unknown as { __oakIntroStarted?: boolean }).__oakIntroStarted = true;
    window.dispatchEvent(new Event(INTRO_START_EVENT));
    setPhase('play');
  }, []);

  // Sem toque, segue sem som depois de um instante.
  useEffect(() => {
    const t = setTimeout(() => start(false), WAIT_SECONDS * 1000);
    const onKey = () => start(true);
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [start]);

  const waiting = phase === 'wait';

  return (
    <div
      aria-hidden
      onClick={waiting ? () => start(true) : undefined}
      className={`oak-preloader fixed inset-0 z-[10000] ${waiting ? 'cursor-pointer' : 'pointer-events-none'}`}
    >
      <motion.div
        className="absolute inset-0 bg-[#D19C57] flex flex-col items-center justify-center"
        initial={{ y: 0 }}
        animate={waiting ? { y: 0 } : { y: '-100%' }}
        transition={{ duration: 0.9, delay: INTRO_SECONDS - 0.6, ease: [0.76, 0, 0.24, 1] }}
        onAnimationComplete={() => {
          if (waiting) return;
          try {
            sessionStorage.setItem('oak-intro', '1');
          } catch {}
        }}
      >
        {waiting ? (
          // Esperando o toque: logo desfocado, respirando de leve
          <motion.div
            key="wait"
            className="w-28 md:w-36 text-[#14250A]"
            initial={{ filter: 'blur(14px)', scale: 1.08, opacity: 0 }}
            animate={{ opacity: 1, scale: [1.08, 1.1, 1.08] }}
            transition={{ opacity: { duration: 0.4 }, scale: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } }}
          >
            <OakLogo symbolOnly intro={false} />
          </motion.div>
        ) : (
          // Respiro de foco: desfocado → foca → desfoca → foca
          <motion.div
            key="play"
            className="w-28 md:w-36 text-[#14250A]"
            initial={{ filter: 'blur(14px)', scale: 1.08 }}
            animate={{ filter: ['blur(14px)', 'blur(0px)', 'blur(7px)', 'blur(0px)'], scale: [1.08, 1, 1.04, 1] }}
            transition={{ duration: 1.1, times: [0, 0.35, 0.6, 1], ease: 'easeInOut' }}
          >
            <OakLogo symbolOnly delay={0} />
          </motion.div>
        )}

        {/* Convite para tocar */}
        <motion.p
          className="absolute bottom-[22%] flex items-center gap-2 text-[10px] md:text-[11px] font-bold uppercase tracking-[0.3em] text-[#14250A]/75"
          initial={{ opacity: 0, y: 6 }}
          animate={waiting ? { opacity: 1, y: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.4, delay: waiting ? 0.3 : 0 }}
        >
          <Volume2 className="w-4 h-4" strokeWidth={1.8} />
          <span className="oak-touch">Toque para ouvir</span>
          <span className="oak-mouse">Clique para ouvir</span>
        </motion.p>

        {/* Flash de câmera */}
        {!waiting && (
          <motion.div
            className="absolute inset-0 bg-[#F8F6E5]"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.9, 0] }}
            transition={{ duration: 0.45, delay: FLASH_AT, times: [0, 0.15, 1] }}
          />
        )}
      </motion.div>
      <style>{`
        html.seen-intro .oak-preloader { display: none; }
        .oak-preloader { animation: oakPreloaderFailsafe 0s linear ${WAIT_SECONDS + INTRO_SECONDS + 2}s forwards; }
        @keyframes oakPreloaderFailsafe { to { visibility: hidden; pointer-events: none; } }
        @media (prefers-reduced-motion: reduce) { .oak-preloader { display: none; } }
        .oak-mouse { display: none; }
        @media (hover: hover) and (pointer: fine) { .oak-touch { display: none; } .oak-mouse { display: inline; } }
      `}</style>
    </div>
  );
}

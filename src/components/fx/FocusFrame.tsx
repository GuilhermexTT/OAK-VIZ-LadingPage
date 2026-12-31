'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Versão sutil do "Visor da câmera" para as páginas internas.
 * A foto entra levemente desfocada e foca quando aparece na tela (com um pequeno respiro),
 * e quatro cantinhos de foco se fecham em volta dela. No computador, os cantinhos
 * também apertam um pouco ao passar o mouse.
 */
export default function FocusFrame({
  children,
  label,
  className = 'relative',
  delay = 0,
}: {
  children: ReactNode;
  /** Texto pequeno no canto (ex.: número do quadro). */
  label?: string;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={`group/focus ${className}`}
      initial="out"
      whileInView="in"
      viewport={{ once: true, amount: 0.35 }}
    >
      <motion.div
        className="relative h-full w-full"
        variants={{
          out: { filter: reduce ? 'blur(0px)' : 'blur(8px)' },
          in: {
            filter: reduce ? 'blur(0px)' : ['blur(8px)', 'blur(0px)', 'blur(2px)', 'blur(0px)'],
            transition: { duration: 1.1, delay, times: [0, 0.45, 0.7, 1], ease: 'easeOut' },
          },
        }}
      >
        {children}
      </motion.div>

      {/* Cantinhos de foco */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-3 md:inset-4 z-10 transition-[inset] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:group-hover/focus:inset-6"
        variants={{
          out: { opacity: 0, scale: 1.06 },
          in: { opacity: 1, scale: 1, transition: { duration: 0.7, delay: delay + 0.3, ease: [0.16, 1, 0.3, 1] } },
        }}
      >
        {['top-0 left-0 border-t border-l', 'top-0 right-0 border-t border-r', 'bottom-0 left-0 border-b border-l', 'bottom-0 right-0 border-b border-r'].map((c) => (
          <span key={c} className={`absolute w-4 h-4 md:w-5 md:h-5 ${c} border-[#F8F6E5]/80`} />
        ))}
        {label && (
          <span className="absolute top-[3px] left-6 md:left-7 text-[9px] md:text-[10px] font-semibold tracking-[0.2em] tabular-nums text-[#F8F6E5]/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
            {label}
          </span>
        )}
      </motion.div>
    </motion.div>
  );
}

/** Linha de dados técnicos, estilo visor, para títulos das páginas internas. */
export function ViewfinderLine({ items, className = '' }: { items: string[]; className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 md:gap-5 text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.25em] tabular-nums text-marrom-escuro-1/45 ${className}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-[#D19C57] animate-pulse" />
      {items.map((t, i) => (
        <span key={i} className="flex items-center gap-3 md:gap-5">
          {i > 0 && <span className="w-3 h-px bg-marrom-escuro-1/25" />}
          {t}
        </span>
      ))}
    </div>
  );
}

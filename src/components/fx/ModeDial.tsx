'use client';

import { useId, useRef } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';

export type DialMode = { key: string; label: string };

/** Ícones simples desenhados no disco (centro em 100,30). */
function Icon({ k, color }: { k: string; color: string }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (k === 'casamento')
    return (
      <g {...p}>
        <circle cx="94" cy="32" r="7.5" />
        <circle cx="106" cy="32" r="7.5" />
        <path d="M91 22.5 l3 -3.5 l3 3.5" />
      </g>
    );
  if (k === 'imobiliario')
    return (
      <g {...p}>
        <path d="M89 29 L100 20 L111 29" />
        <path d="M92 27 V40 H108 V27" />
        <path d="M98 40 V33 H102 V40" />
      </g>
    );
  return (
    <g {...p}>
      <rect x="88" y="25" width="24" height="15" rx="2" />
      <path d="M95 25 V21.5 H105 V25" />
      <path d="M88 31.5 H112" />
    </g>
  );
}

const STEP = 62; // graus entre um modo e outro no disco

/**
 * Disco de modos, como o botão giratório de uma câmera.
 * Cada posição é um tipo de trabalho; a marca de cima mostra o escolhido.
 * Tocar num nome escolhe aquele modo, tocar no centro passa para o próximo,
 * arrastar para os lados gira o disco, e as setas do teclado também funcionam.
 */
export default function ModeDial({
  modes,
  value,
  onChange,
  className = '',
}: {
  modes: DialMode[];
  value: number;
  onChange: (i: number) => void;
  className?: string;
}) {
  const faceId = `dial-face-${useId().replace(/:/g, '')}`;
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const start = (modes.length - 1) / 2;
  const angle = (i: number) => (i - start) * STEP;
  const go = (i: number) => onChange(Math.max(0, Math.min(modes.length - 1, i)));
  const next = () => onChange((value + 1) % modes.length);
  const current = modes[value];

  return (
    <div data-dial className={`flex flex-col items-center select-none ${className}`}>
      {/* marca fixa que aponta o modo escolhido */}
      <span aria-hidden className="w-0 h-0 border-x-[6px] border-x-transparent border-t-[9px] border-t-[#D19C57] mb-1" />
      <div
        role="radiogroup"
        aria-label="Escolha o tipo de trabalho"
        tabIndex={0}
        data-cursor="Girar"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(value + 1); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(value - 1); }
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          // só prende o ponteiro quando vira arrasto, para os toques nos nomes continuarem funcionando
          if (Math.abs(dx) > 8 && !d.moved) {
            d.moved = true;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }
          if (Math.abs(dx) > 34) {
            // arrastar para a esquerda gira o disco e traz o modo da direita
            go(value + (dx < 0 ? 1 : -1));
            drag.current = { x: e.clientX, moved: true };
          }
        }}
        onPointerUp={() => {
          // deixa o "moved" valer para o clique que vem logo depois do arrasto
          setTimeout(() => (drag.current = null), 0);
        }}
        onPointerCancel={() => (drag.current = null)}
        className="relative w-[118px] h-[118px] md:w-[170px] md:h-[170px] rounded-full touch-none cursor-grab active:cursor-grabbing outline-none focus-visible:ring-2 focus-visible:ring-[#D19C57] focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
      >
        <motion.svg
          viewBox="0 0 200 200"
          className="w-full h-full drop-shadow-[0_10px_25px_rgba(0,0,0,0.6)]"
          animate={{ rotate: -angle(value) }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        >
          <defs>
            <radialGradient id={faceId} cx="45%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#3a3a36" />
              <stop offset="70%" stopColor="#1c1c1a" />
              <stop offset="100%" stopColor="#111110" />
            </radialGradient>
          </defs>
          {/* borda serrilhada */}
          <circle cx="100" cy="100" r="98" fill="#2a2a27" />
          {Array.from({ length: 90 }).map((_, i) => (
            <rect key={i} x="99" y="2" width="2" height="9" rx="1" fill="#0d0d0c" transform={`rotate(${i * 4} 100 100)`} />
          ))}
          <circle cx="100" cy="100" r="86" fill={`url(#${faceId})`} stroke="rgba(248,246,229,0.15)" strokeWidth="1" />
          {modes.map((m, i) => {
            const on = i === value;
            return (
              <g
                key={m.key}
                role="radio"
                aria-checked={on}
                aria-label={m.label}
                transform={`rotate(${angle(i)} 100 100)`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!drag.current?.moved) go(i);
                }}
                className="cursor-pointer"
              >
                <rect x="72" y="12" width="56" height="50" fill="transparent" />
                <Icon k={m.key} color={on ? '#D19C57' : 'rgba(248,246,229,0.6)'} />
                <text x="100" y="56" textAnchor="middle" fontSize="8.5" fontWeight="700" letterSpacing="0.8" fill={on ? '#F8F6E5' : 'rgba(248,246,229,0.45)'}>
                  {m.label.toUpperCase()}
                </text>
              </g>
            );
          })}
          {/* centro do disco: toque passa para o próximo modo */}
          <circle
            cx="100"
            cy="100"
            r="28"
            fill="#161615"
            stroke="rgba(248,246,229,0.2)"
            strokeWidth="1"
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              if (!drag.current?.moved) next();
            }}
          />
          <circle cx="100" cy="100" r="20" fill="none" stroke="rgba(248,246,229,0.08)" strokeWidth="5" pointerEvents="none" />
        </motion.svg>
      </div>
      {/* legenda em português claro, para quem não conhece câmera */}
      <div className="mt-2 text-center text-[#F8F6E5] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
        <p className="text-[9px] md:text-[10px] uppercase tracking-[0.25em] font-bold text-[#F8F6E5]/70">Gire e escolha</p>
        <AnimatePresence mode="wait">
          <motion.div key={current?.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <Link
              href={`/portfolio/${current?.key}`}
              data-cursor="Ver"
              className="inline-block mt-1 font-classic italic text-lg md:text-xl hover:text-[#D19C57] transition-colors"
            >
              Ver {current?.label} →
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

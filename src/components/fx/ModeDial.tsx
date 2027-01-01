'use client';

import { useId, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

export type DialMode = { key: string; label: string };

// O disco fica no canto de baixo, à direita: o centro dele é o próprio canto da tela,
// e só um quarto aparece, como o botão de modos na ponta da câmera.
const C = 200; // centro (canto) no viewBox 0..200
const INDEX = 225; // ângulo da marca fixa (diagonal)
const STEP = 31; // graus entre um modo e outro
const R_OUT = 192;
const R_KNURL = 184;
const R_TEXT = 156;
const R_ICON = 128;
const R_FACE = 108;

const rad = (d: number) => (d * Math.PI) / 180;
const pt = (r: number, a: number) => [C + r * Math.cos(rad(a)), C + r * Math.sin(rad(a))] as const;
const arc = (r: number, a1: number, a2: number) => {
  const [x1, y1] = pt(r, a1);
  const [x2, y2] = pt(r, a2);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

/** Ícones simples, desenhados em volta de (100,30) e depois levados para a posição de cada modo. */
function Icon({ k, color }: { k: string; color: string }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (k === 'casamento')
    return (
      <g {...p}>
        <circle cx="95" cy="31" r="6.5" />
        <circle cx="105" cy="31" r="6.5" />
      </g>
    );
  if (k === 'imobiliario')
    return (
      <g {...p}>
        <path d="M90 31 L100 22 L110 31" />
        <path d="M93 29 V39 H107 V29" />
      </g>
    );
  return (
    <g {...p}>
      <rect x="89" y="25" width="22" height="14" rx="2" />
      <path d="M95.5 25 V22 H104.5 V25" />
    </g>
  );
}

/**
 * Disco de modos no canto da tela. Cada posição é um tipo de trabalho, com o nome escrito em curva
 * acompanhando o círculo. Girar com o dedo ou o mouse, tocar num nome ou usar as setas do teclado troca o modo;
 * o botão do canto abre o portfólio do modo escolhido.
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
  const uid = useId().replace(/:/g, '');
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ a: number; moved: boolean } | null>(null);
  const start = (modes.length - 1) / 2;
  const base = (i: number) => INDEX + (i - start) * STEP;
  const go = (i: number) => onChange(Math.max(0, Math.min(modes.length - 1, i)));
  const current = modes[value];

  // ângulo do ponteiro em volta do canto (centro do disco)
  const angleAt = (x: number, y: number) => {
    const r = boxRef.current!.getBoundingClientRect();
    return (Math.atan2(y - r.bottom, x - r.right) * 180) / Math.PI;
  };

  return (
    <div data-dial className={`relative select-none ${className}`}>
      <div
        ref={boxRef}
        role="radiogroup"
        aria-label="Escolha o tipo de trabalho"
        tabIndex={0}
        data-cursor="Girar"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); go(value + 1); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); go(value - 1); }
        }}
        onPointerDown={(e) => {
          drag.current = { a: angleAt(e.clientX, e.clientY), moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const a = angleAt(e.clientX, e.clientY);
          let delta = a - d.a;
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
          if (Math.abs(delta) > 4 && !d.moved) {
            d.moved = true;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }
          if (Math.abs(delta) > STEP * 0.55) {
            // girar no sentido do relógio traz o modo que estava antes
            go(value + (delta > 0 ? -1 : 1));
            d.a = a;
          }
        }}
        onPointerUp={() => setTimeout(() => (drag.current = null), 0)}
        onPointerCancel={() => (drag.current = null)}
        className="relative w-[172px] h-[172px] md:w-[240px] md:h-[240px] touch-none cursor-grab active:cursor-grabbing outline-none"
      >
        <motion.svg
          viewBox="0 0 200 200"
          className="absolute inset-0 w-full h-full overflow-visible"
          style={{ originX: 1, originY: 1 }}
          animate={{ rotate: -(value - start) * STEP }}
          transition={{ type: 'spring', stiffness: 220, damping: 20 }}
        >
          <defs>
            <radialGradient id={`f-${uid}`} cx="200" cy="200" r="192" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#151514" />
              <stop offset="55%" stopColor="#1f1f1d" />
              <stop offset="85%" stopColor="#2b2a27" />
              <stop offset="100%" stopColor="#171716" />
            </radialGradient>
            {modes.map((m, i) => (
              <path key={m.key} id={`t-${uid}-${i}`} d={arc(R_TEXT, base(i) - 28, base(i) + 28)} />
            ))}
          </defs>
          {/* corpo do disco */}
          <circle cx={C} cy={C} r={R_OUT} fill={`url(#f-${uid})`} fillOpacity="0.92" />
          <circle cx={C} cy={C} r={R_OUT - 0.5} fill="none" stroke="rgba(248,246,229,0.25)" strokeWidth="1" />
          {/* serrilhado da borda */}
          {Array.from({ length: 140 }).map((_, i) => {
            const a = i * 2.6;
            const [x1, y1] = pt(R_KNURL, a);
            const [x2, y2] = pt(R_OUT - 2, a);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(0,0,0,0.35)" strokeWidth="0.9" />;
          })}
          <circle cx={C} cy={C} r={R_KNURL - 2} fill="none" stroke="rgba(248,246,229,0.12)" strokeWidth="0.8" />
          <circle cx={C} cy={C} r={R_FACE + 4} fill="none" stroke="rgba(248,246,229,0.12)" strokeWidth="0.8" />
          {/* modos: ícone e nome em curva */}
          {modes.map((m, i) => {
            const on = i === value;
            return (
              <g
                key={m.key}
                role="radio"
                aria-checked={on}
                aria-label={m.label}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!drag.current?.moved) go(i);
                }}
              >
                <path d={arc((R_TEXT + R_ICON) / 2 - 4, base(i) - STEP / 2, base(i) + STEP / 2)} stroke="transparent" strokeWidth="64" fill="none" />
                <g transform={`rotate(${base(i) + 90} ${C} ${C}) translate(100 ${C - R_ICON - 30})`}>
                  <Icon k={m.key} color={on ? '#D19C57' : 'rgba(248,246,229,0.55)'} />
                </g>
                <text fontSize="11" fontWeight={on ? 700 : 600} letterSpacing="1.2" fill={on ? '#F8F6E5' : 'rgba(248,246,229,0.5)'}>
                  <textPath href={`#t-${uid}-${i}`} startOffset="50%" textAnchor="middle">
                    {m.label.toUpperCase()}
                  </textPath>
                </text>
              </g>
            );
          })}
        </motion.svg>

        {/* marca fixa que aponta o modo escolhido */}
        <svg aria-hidden viewBox="0 0 200 200" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
          {(() => {
            const [tx, ty] = pt(R_OUT - 4, INDEX);
            const [lx, ly] = pt(R_OUT + 7, INDEX - 3);
            const [rx, ry] = pt(R_OUT + 7, INDEX + 3);
            return <path d={`M ${tx} ${ty} L ${lx} ${ly} L ${rx} ${ry} Z`} fill="#D19C57" />;
          })()}
        </svg>

        {/* botão do canto: abre o portfólio do modo escolhido */}
        <Link
          href={`/portfolio/${current?.key}`}
          data-cursor="Ver"
          aria-label={`Ver portfólio de ${current?.label}`}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-0 bottom-0 w-[48%] h-[48%] rounded-tl-full bg-[#D19C57] text-[#14250A] flex items-end justify-end pr-[14%] pb-[14%] hover:bg-[#F8F6E5] transition-colors"
        >
          <span className="text-[10px] md:text-[11px] font-bold tracking-[0.2em] uppercase leading-tight text-right">
            Ver
            <br />
            fotos →
          </span>
        </Link>
      </div>
    </div>
  );
}

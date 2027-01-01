'use client';

import { useId, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

export type DialItem = { key: string; label: string; href?: string };

// Roda inteira, como o disco de modos de uma câmera. A marca fica em cima: o que estiver ali é o escolhido.
const C = 150; // centro no viewBox 0..300
const R_OUT = 146;
const R_GRIP = 134; // começo das ranhuras da borda
const R_ICON = 102; // ícones das categorias
const R_HUB = 70; // anel escuro em volta do botão
const R_BTN = 56; // botão dourado do centro
const TOP = -90;

const rad = (d: number) => (d * Math.PI) / 180;
const pt = (r: number, a: number) => [C + r * Math.cos(rad(a)), C + r * Math.sin(rad(a))] as const;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Ícones simples, desenhados em volta de (100,31). */
function Icon({ k, color }: { k: string; color: string }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const key = k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (key.includes('casamento'))
    return (
      <g {...p}>
        <circle cx="95" cy="31" r="6.5" />
        <circle cx="105" cy="31" r="6.5" />
      </g>
    );
  if (key.includes('imobili'))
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
 * Roda de categorias. Girar com o dedo ou o mouse, tocar num ícone ou usar as setas do teclado troca a categoria;
 * o botão do meio abre o portfólio da categoria escolhida. `turn` conta as voltas (pode passar de uma ponta à outra).
 */
export default function CategoryDial({
  items,
  turn,
  onTurn,
  className = '',
}: {
  items: DialItem[];
  turn: number;
  onTurn: (t: number) => void;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ a: number; moved: boolean } | null>(null);
  const n = items.length;
  const STEP = 360 / n;
  const value = mod(turn, n);
  const current = items[value];

  const angleAt = (x: number, y: number) => {
    const r = boxRef.current!.getBoundingClientRect();
    return (Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  // vai até a categoria i pelo caminho mais curto
  const goTo = (i: number) => {
    let d = mod(i - value, n);
    if (d > n / 2) d -= n;
    if (d) onTurn(turn + d);
  };
  const ticks = Array.from({ length: 60 }, (_, i) => i * 6);

  return (
    <div data-dial className={`relative select-none ${className}`}>
      {/* marca fixa em cima */}
      <svg aria-hidden viewBox="0 0 20 12" className="absolute left-1/2 -translate-x-1/2 -top-4 w-5 h-3 z-10">
        <path d="M0 0 H20 L10 12 Z" fill="#D19C57" />
      </svg>
      <div
        ref={boxRef}
        role="radiogroup"
        aria-label="Escolha a categoria"
        tabIndex={0}
        data-cursor="Girar"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onTurn(turn + 1); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onTurn(turn - 1); }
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
          if (Math.abs(delta) > Math.min(45, STEP * 0.5)) {
            // girar no sentido do relógio traz a categoria que estava à esquerda
            onTurn(turn + (delta > 0 ? -1 : 1));
            d.a = a;
          }
        }}
        onPointerUp={() => setTimeout(() => (drag.current = null), 0)}
        onPointerCancel={() => (drag.current = null)}
        className="relative w-[256px] h-[256px] md:w-[340px] md:h-[340px] touch-none cursor-grab active:cursor-grabbing outline-none rounded-full shadow-[0_30px_60px_-25px_rgba(20,37,10,0.55)]"
      >
        {/* corpo da roda (fixo) */}
        <svg aria-hidden viewBox="0 0 300 300" className="absolute inset-0 w-full h-full pointer-events-none">
          <defs>
            <radialGradient id={`f-${uid}`} cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#2a2925" />
              <stop offset="75%" stopColor="#1b1b19" />
              <stop offset="100%" stopColor="#111110" />
            </radialGradient>
          </defs>
          <circle cx={C} cy={C} r={R_OUT} fill={`url(#f-${uid})`} />
          <circle cx={C} cy={C} r={R_OUT - 0.5} fill="none" stroke="rgba(248,246,229,0.3)" strokeWidth="1" />
          <circle cx={C} cy={C} r={R_GRIP - 4} fill="none" stroke="rgba(248,246,229,0.12)" strokeWidth="0.8" />
        </svg>

        {/* parte que gira: ranhuras da borda e ícones */}
        <motion.svg
          viewBox="0 0 300 300"
          className="absolute inset-0 w-full h-full"
          animate={{ rotate: -turn * STEP }}
          transition={{ type: 'spring', stiffness: 200, damping: 22 }}
        >
          {ticks.map((a) => {
            const [x1, y1] = pt(R_GRIP, a);
            const [x2, y2] = pt(R_OUT - 3, a);
            return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(248,246,229,0.22)" strokeWidth="1.2" />;
          })}
          {items.map((m, i) => {
            const on = i === value;
            const a = TOP + i * STEP;
            const [x, y] = pt(R_ICON, a);
            return (
              <g
                key={m.key}
                role="radio"
                aria-checked={on}
                aria-label={m.label}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!drag.current?.moved) goTo(i);
                }}
              >
                <circle cx={x} cy={y} r="24" fill={on ? 'rgba(209,156,87,0.16)' : 'rgba(248,246,229,0.03)'} stroke={on ? 'rgba(209,156,87,0.8)' : 'rgba(248,246,229,0.16)'} strokeWidth="1.2" />
                <g transform={`translate(${x} ${y}) rotate(${a - TOP}) scale(1.35) translate(-100 -31)`}>
                  <Icon k={m.key} color={on ? '#D19C57' : 'rgba(248,246,229,0.65)'} />
                </g>
              </g>
            );
          })}
        </motion.svg>

        {/* miolo fixo */}
        <svg aria-hidden viewBox="0 0 300 300" className="absolute inset-0 w-full h-full pointer-events-none">
          <circle cx={C} cy={C} r={R_HUB} fill="#121211" stroke="rgba(248,246,229,0.18)" strokeWidth="1" />
          <circle cx={C} cy={C} r={R_BTN} fill="#D19C57" />
          <text x={C} y={C - 2} textAnchor="middle" fontSize="15" fontWeight="800" letterSpacing="2" fill="#14250A">VER</text>
          <text x={C} y={C + 16} textAnchor="middle" fontSize="15" fontWeight="800" letterSpacing="2" fill="#14250A">FOTOS</text>
        </svg>

        {/* botão do meio: abre o portfólio da categoria escolhida */}
        <Link
          href={current?.href ?? '#'}
          data-cursor="Ver"
          aria-label={`Ver fotos de ${current?.label}`}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute rounded-full"
          style={{ left: `${((C - R_BTN) / 300) * 100}%`, top: `${((C - R_BTN) / 300) * 100}%`, width: `${((2 * R_BTN) / 300) * 100}%`, height: `${((2 * R_BTN) / 300) * 100}%` }}
        />
      </div>
    </div>
  );
}

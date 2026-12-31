'use client';

import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

/**
 * Cursor próprio: um ponto que segue o mouse na hora e um anel que vem atrás, com atraso.
 * Sobre links e botões o anel cresce; sobre elementos com data-cursor="Texto" ele mostra o texto.
 * Só aparece em computador (em telas de toque não existe cursor).
 */
export default function CustomCursor() {
  const pathname = usePathname();
  const inStudio = pathname?.startsWith('/studio');
  const [enabled, setEnabled] = useState(false);
  const [hover, setHover] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [down, setDown] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 350, damping: 30, mass: 0.5 });
  const ry = useSpring(y, { stiffness: 350, damping: 30, mass: 0.5 });

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduce || inStudio) return;

    const updateTarget = (target: Element | null) => {
      const el = (target as HTMLElement | null)?.closest?.('[data-cursor], a, button, [role="button"]') as HTMLElement | null;
      setHover(!!el);
      setLabel(el?.dataset.cursor ?? null);
    };
    // Ao rolar sem mexer o mouse, o elemento embaixo do cursor muda.
    const onScroll = () => updateTarget(document.elementFromPoint(x.get(), y.get()));
    const onMove = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      if (!document.documentElement.classList.contains('has-custom-cursor')) {
        document.documentElement.classList.add('has-custom-cursor');
        setEnabled(true);
      }
      updateTarget(e.target as Element);
    };
    const onLeave = () => setVisible(false);
    const onDown = () => setDown(true);
    const onUp = () => setDown(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
      setEnabled(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, [x, y, inStudio]);

  if (!enabled || inStudio) return null;

  // data-cursor="hide": a área tem um cursor próprio (ex.: o ponto de foco do visor)
  const hidden = label === 'hide';
  const size = label && !hidden ? 96 : hover ? 56 : 34;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[9999]" style={{ opacity: visible && !hidden ? 1 : 0, transition: 'opacity .3s' }}>
      {/* Anel */}
      <motion.div
        className="absolute top-0 left-0 rounded-full flex items-center justify-center"
        style={{ x: rx, y: ry, translateX: '-50%', translateY: '-50%' }}
        animate={{
          width: size,
          height: size,
          scale: down ? 0.85 : 1,
          backgroundColor: label ? 'rgba(209,156,87,0.92)' : hover ? 'rgba(209,156,87,0.18)' : 'rgba(209,156,87,0)',
          borderColor: label ? 'rgba(209,156,87,0)' : 'rgba(209,156,87,0.9)',
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      >
        <div className="absolute inset-0 rounded-full border" style={{ borderColor: 'inherit' }} />
        {/* Anel interno, como a lente do logo */}
        <motion.div
          className="absolute rounded-full border border-[#D19C57]"
          animate={{ inset: hover ? '18%' : '24%', opacity: label ? 0 : 0.9 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        />
        <AnimatePresence>
          {label && (
            <motion.span
              key={label}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F8F6E5]"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
      {/* Ponto */}
      <motion.div
        className="absolute top-0 left-0 w-1.5 h-1.5 rounded-full bg-[#D19C57]"
        style={{ x, y, translateX: '-50%', translateY: '-50%' }}
        animate={{ opacity: label ? 0 : 1 }}
      />
    </div>
  );
}

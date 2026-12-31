'use client';

import { useRef } from 'react';
import OakLogo from './OakLogo';
import { motion, useScroll, useVelocity, useSpring, useTransform, useMotionValue, useAnimationFrame, wrap } from 'framer-motion';

/**
 * Faixa de texto infinita. Anda sozinha e acelera (ou inverte) conforme a velocidade do scroll.
 */
export default function Marquee({ items, baseVelocity = -2, className = '' }: { items: string[]; baseVelocity?: number; className?: string }) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smooth = useSpring(scrollVelocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smooth, [-1000, 0, 1000], [-0.6, 0, 0.6], { clamp: false });
  const dir = useRef(1);

  useAnimationFrame((_, delta) => {
    let move = dir.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = -1;
    else if (f > 0) dir.current = 1;
    move += dir.current * move * f;
    baseX.set(baseX.get() + move);
  });

  const x = useTransform(baseX, (v) => `${wrap(-25, -50, v)}%`);
  const row = [...items, ...items];

  return (
    <div className={`overflow-hidden whitespace-nowrap flex ${className}`} aria-hidden>
      <motion.div className="flex whitespace-nowrap" style={{ x }}>
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className="flex shrink-0">
            {row.map((t, i) => (
              <span key={`${k}-${i}`} className="flex items-center">
                <span className="px-6 md:px-10">{t}</span>
                <OakLogo symbolOnly intro={false} className="w-6 md:w-9 h-auto text-[#D19C57] shrink-0" title="" />
              </span>
            ))}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

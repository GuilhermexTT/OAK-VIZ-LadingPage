'use client';

import { motion, useMotionValue, useTransform, type MotionValue } from 'framer-motion';
import { LOGO_PATHS } from './logoPaths';

const ease = [0.16, 1, 0.3, 1] as const;
const LETTERS = ['o', 'a', 'k', 'v', 'i', 'z'] as const;

// Centro aproximado da lente do símbolo, em unidades do viewBox.
const LENS_CX = 130;
const LENS_CY = 261;

type Props = {
  className?: string;
  /** Mostra só o símbolo (folha + lente), sem o texto "oak viz". */
  symbolOnly?: boolean;
  /** Ponteiro normalizado (-1..1). Quando passado, a lente "olha" para o mouse. */
  px?: MotionValue<number>;
  py?: MotionValue<number>;
  /** Anima a entrada (letras subindo, lente focando, visor piscando). */
  intro?: boolean;
  delay?: number;
  title?: string;
};

/**
 * Logo da Oak Viz em SVG, separado em partes para poder animar cada uma:
 * a folha, a lente da câmera, o visor (quadradinho) e cada letra.
 */
export default function OakLogo({ className = '', symbolOnly = false, px, py, intro = true, delay = 0, title = 'Oak Viz' }: Props) {
  const zero = useMotionValue(0);
  const lx = useTransform(px ?? zero, (v) => v * 12);
  const ly = useTransform(py ?? zero, (v) => v * 12);

  const viewBox = symbolOnly ? '0 0 380 388' : '0 0 1600 388';

  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label={title} fill="currentColor" fillRule="evenodd" overflow="visible">
      {/* Folha + anel externo da lente */}
      <motion.path
        d={LOGO_PATHS.body}
        initial={intro ? { opacity: 0, scale: 0.85, rotate: -12 } : false}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 1.4, delay, ease }}
        style={{ transformOrigin: `${LENS_CX}px ${LENS_CY}px`, transformBox: 'view-box' }}
      />

      {/* Lente interna: foca na entrada e depois segue o ponteiro */}
      <motion.g style={{ x: lx, y: ly }}>
        <motion.path
          d={LOGO_PATHS.lens}
          initial={intro ? { scale: 1.6, opacity: 0, filter: 'blur(6px)' } : false}
          animate={{ scale: [1.6, 0.85, 1], opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.3, delay: delay + 0.35, ease, times: [0, 0.6, 1] }}
          style={{ transformOrigin: `${LENS_CX}px ${LENS_CY}px`, transformBox: 'view-box' }}
        />
      </motion.g>

      {/* Visor: pisca como um "clique" de câmera */}
      <motion.path
        d={LOGO_PATHS.finder}
        initial={intro ? { opacity: 0 } : false}
        animate={{ opacity: [0, 1, 0.2, 1] }}
        transition={{ duration: 0.6, delay: delay + 1.1, times: [0, 0.3, 0.6, 1] }}
      />

      {!symbolOnly &&
        LETTERS.map((l, i) => (
          <motion.path
            key={l}
            d={LOGO_PATHS[l]}
            initial={intro ? { opacity: 0, y: 70 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: delay + 0.5 + i * 0.07, ease }}
          />
        ))}
    </svg>
  );
}

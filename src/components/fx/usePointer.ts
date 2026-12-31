'use client';

import { useEffect } from 'react';
import { useMotionValue, useSpring, type MotionValue } from 'framer-motion';

/**
 * Ponteiro normalizado (-1 a 1) compartilhado pelas animações.
 * - Computador: segue o mouse.
 * - Celular: segue o dedo enquanto toca na tela, e a inclinação do aparelho
 *   (giroscópio) quando o navegador permite. Sem nada disso, faz um balanço suave sozinho.
 */
export function usePointer(): { x: MotionValue<number>; y: MotionValue<number> } {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 60, damping: 18, mass: 0.6 });
  const y = useSpring(rawY, { stiffness: 60, damping: 18, mass: 0.6 });

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let lastInput = 0;
    let raf = 0;

    const setFromClient = (cx: number, cy: number) => {
      rawX.set((cx / window.innerWidth) * 2 - 1);
      rawY.set((cy / window.innerHeight) * 2 - 1);
      lastInput = performance.now();
    };

    const onMove = (e: PointerEvent) => setFromClient(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) setFromClient(t.clientX, t.clientY);
    };

    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      // gamma: esquerda/direita (-90..90), beta: frente/trás (-180..180). Celular em pé ≈ beta 45.
      rawX.set(Math.max(-1, Math.min(1, e.gamma / 25)));
      rawY.set(Math.max(-1, Math.min(1, (e.beta - 45) / 25)));
      lastInput = performance.now();
    };

    // iOS só libera o giroscópio depois de um toque e de uma permissão.
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } })
      .DeviceOrientationEvent;
    const askPermission = () => {
      if (DOE?.requestPermission) {
        DOE.requestPermission()
          .then((r) => r === 'granted' && window.addEventListener('deviceorientation', onOrient))
          .catch(() => {});
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    if (coarse) {
      window.addEventListener('touchmove', onTouch, { passive: true });
      if (DOE?.requestPermission) {
        window.addEventListener('touchend', askPermission, { once: true });
      } else {
        window.addEventListener('deviceorientation', onOrient);
      }
    }

    // Balanço automático quando ninguém mexe há um tempo (principalmente no celular).
    const idle = (t: number) => {
      if (performance.now() - lastInput > 2500) {
        const s = t / 1000;
        rawX.set(Math.sin(s * 0.45) * 0.55);
        rawY.set(Math.cos(s * 0.35) * 0.4);
      }
      raf = requestAnimationFrame(idle);
    };
    if (coarse) raf = requestAnimationFrame(idle);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', askPermission);
      window.removeEventListener('deviceorientation', onOrient);
      cancelAnimationFrame(raf);
    };
  }, [rawX, rawY]);

  return { x, y };
}

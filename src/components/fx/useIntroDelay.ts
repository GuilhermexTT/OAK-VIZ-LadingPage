'use client';

import { useEffect, useState } from 'react';
import { INTRO_SECONDS, INTRO_START_EVENT, introWillPlay } from '@/components/fx/intro';

/**
 * Atraso (em segundos) para as animações de entrada do Hero.
 * Na primeira visita espera a abertura com o logo começar (ela espera o clique da pessoa).
 */
export function useIntroDelay() {
  const [plays] = useState(introWillPlay);
  const [go, setGo] = useState(!plays);
  useEffect(() => {
    if (go) return;
    const start = () => setGo(true);
    if ((window as unknown as { __oakIntroStarted?: boolean }).__oakIntroStarted) start();
    window.addEventListener(INTRO_START_EVENT, start);
    return () => window.removeEventListener(INTRO_START_EVENT, start);
  }, [go]);
  const delay = !plays ? 0 : go ? INTRO_SECONDS - 0.4 : 999;
  return { delay, go };
}

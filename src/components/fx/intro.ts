// Configuração da abertura com o logo (arquivo sem 'use client' para poder ser usado no layout).

/** Duração da abertura, em segundos. A abertura do Hero espera esse tempo na primeira visita. */
export const INTRO_SECONDS = 2.4;

/**
 * Quanto tempo a abertura espera um toque (para tocar com som) antes de seguir sozinha, sem som, em segundos.
 * Os navegadores não deixam tocar som antes de um toque ou clique.
 */
export const WAIT_SECONDS = 2.2;

/** Evento disparado no window quando a animação do logo começa (com ou sem som). */
export const INTRO_START_EVENT = 'oak-intro-start';

/** true se a abertura vai aparecer nesta visita (só na primeira vez da sessão). */
export function introWillPlay() {
  if (typeof document === 'undefined') return false;
  return !document.documentElement.classList.contains('seen-intro');
}

/** Script que roda antes da página aparecer, para não repetir a abertura na mesma sessão. */
export const introScript = `try{if(sessionStorage.getItem('oak-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('seen-intro')}catch(e){}`;

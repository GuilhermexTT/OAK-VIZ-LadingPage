// Sons da abertura, gerados aqui mesmo por código (sem arquivos de áudio e sem licença de terceiros):
// o motor do foco automático, o "bip-bip" de foco confirmado e o clique do obturador.
// Os navegadores só tocam som depois de um toque ou clique; por isso a abertura espera um toque.

type Synth = (sr: number) => Float32Array;

/** Ruído com semente fixa, para o som sair igual toda vez. */
function noise(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

/** Filtro passa-banda simples (biquad, RBJ). */
function bandpass(sr: number, freq: number, q: number) {
  const w = (2 * Math.PI * freq) / sr;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const b0 = alpha / a0, b2 = -alpha / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - alpha) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => {
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

/** Motor do foco: um zumbido curto e baixo, que sobe um pouco de tom enquanto a lente anda. */
export const focusMotor = (dur: number, seed: number): Synth => (sr) => {
  const n = Math.floor(sr * dur);
  const out = new Float32Array(n);
  const rnd = noise(seed);
  const bp = bandpass(sr, 1100, 2.5);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const p = t / dur;
    const f = 95 + 45 * p + 6 * Math.sin(2 * Math.PI * 23 * t); // engrenagem
    ph += (2 * Math.PI * f) / sr;
    // pulso estreito = som de engrenagem, mais rico que um seno
    const gear = Math.pow(Math.max(0, Math.sin(ph)), 6) - 0.2;
    const hiss = bp(rnd()) * 0.45;
    const env = Math.min(1, t / 0.015) * Math.min(1, (dur - t) / 0.03);
    out[i] = (gear * 0.7 + hiss) * env * 0.3;
  }
  // tique de parada no fim
  const tick = bandpass(sr, 3200, 3);
  const r2 = noise(seed + 7);
  const start = n - Math.floor(sr * 0.012);
  for (let i = start; i < n; i++) {
    const t = (i - start) / sr;
    out[i] += tick(r2()) * Math.exp(-t / 0.002) * 0.9;
  }
  return out;
};

/** "Bip-bip" de foco confirmado, curto e suave. */
export const focusBeep: Synth = (sr) => {
  const one = 0.055, gap = 0.045;
  const n = Math.floor(sr * (one * 2 + gap));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const k = t < one ? t : t - one - gap;
    if (k < 0 || k > one) continue;
    const env = Math.min(1, k / 0.004) * Math.min(1, (one - k) / 0.012);
    out[i] = (Math.sin(2 * Math.PI * 2900 * k) * 0.8 + Math.sin(2 * Math.PI * 5800 * k) * 0.08) * env * 0.16;
  }
  return out;
};

/** Clique do obturador: abre (estalo com corpo grave), espelho e cortina fecham logo depois. */
export const shutter: Synth = (sr) => {
  const dur = 0.24;
  const n = Math.floor(sr * dur);
  const out = new Float32Array(n);
  const hits = [
    { at: 0, amp: 1, f: 2600, body: 150, decay: 0.006 },
    { at: 0.011, amp: 0.35, f: 4200, body: 0, decay: 0.003 },
    { at: 0.085, amp: 0.8, f: 3400, body: 115, decay: 0.008 },
    { at: 0.098, amp: 0.3, f: 1900, body: 0, decay: 0.012 },
  ];
  hits.forEach((h, j) => {
    const rnd = noise(31 + j);
    const bp = bandpass(sr, h.f, 1.4);
    const s0 = Math.floor(h.at * sr);
    for (let i = s0; i < n; i++) {
      const t = (i - s0) / sr;
      const click = bp(rnd()) * Math.exp(-t / h.decay) * 2.2;
      const thump = h.body ? Math.sin(2 * Math.PI * h.body * t) * Math.exp(-t / 0.03) * 0.5 : 0;
      out[i] += (click + thump) * h.amp;
    }
  });
  // chiadinho mecânico que some
  const rnd = noise(99);
  const bp = bandpass(sr, 900, 0.8);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    out[i] += bp(rnd()) * Math.exp(-t / 0.05) * 0.12;
  }
  for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * 0.9) * 0.62;
  return out;
};

/**
 * Roteiro dos sons, em segundos a partir do começo da animação do logo.
 * Acompanha o Preloader: foca (0 a 0,38 s), desfoca, foca de novo (0,66 a 1,1 s), flash em INTRO_SECONDS - 0,85.
 */
export function introCues(flashAt: number): { at: number; synth: Synth; gain: number }[] {
  return [
    { at: 0.02, synth: focusMotor(0.34, 3), gain: 1 },
    { at: 0.68, synth: focusMotor(0.38, 5), gain: 1 },
    { at: 1.08, synth: focusBeep, gain: 1 },
    { at: flashAt - 0.02, synth: shutter, gain: 1 },
  ];
}

type AudioCtor = typeof AudioContext;
export type SoundStatus = 'tocando' | 'tocando (Web Audio)' | 'bloqueado' | 'sem suporte';

/** Mistura o roteiro inteiro num só áudio (WAV), para tocar num elemento <audio>. */
function renderWav(flashAt: number) {
  const sr = 44100;
  const cues = introCues(flashAt);
  const total = Math.ceil(sr * (cues[cues.length - 1].at + 0.4));
  const mix = new Float32Array(total);
  for (const c of cues) {
    const d = c.synth(sr);
    const s0 = Math.floor(c.at * sr);
    for (let i = 0; i < d.length && s0 + i < total; i++) mix[s0 + i] += d[i] * c.gain * 0.9;
  }
  const buf = new ArrayBuffer(44 + total * 2);
  const v = new DataView(buf);
  const str = (o: number, t: string) => [...t].forEach((ch, k) => v.setUint8(o + k, ch.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + total * 2, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, total * 2, true);
  for (let i = 0; i < total; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, mix[i])) * 32767, true);
  return new Blob([buf], { type: 'audio/wav' });
}

/**
 * Prepara o som da abertura. `play()` precisa ser chamado direto no toque/clique, senão o navegador bloqueia.
 * Toca primeiro num elemento <audio> (no iPhone ele toca mesmo com a chave do silencioso ligada, ao contrário do Web Audio);
 * se o navegador recusar, tenta pelo Web Audio. O resultado vai no evento `oak-intro-sound` (detail = SoundStatus).
 */
export function createIntroSound(flashAt: number) {
  let audio: HTMLAudioElement | null = null;
  try {
    audio = new Audio(URL.createObjectURL(renderWav(flashAt)));
    audio.preload = 'auto';
    audio.load();
  } catch {
    audio = null;
  }
  const report = (s: SoundStatus, err?: unknown) =>
    window.dispatchEvent(new CustomEvent('oak-intro-sound', { detail: { status: s, error: err ? String(err) : '' } }));

  const webAudio = (err?: unknown) => {
    const C: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    if (!C) return report('sem suporte', err);
    try {
      const c = new C();
      const go = () => {
        const t0 = c.currentTime + 0.02;
        for (const cue of introCues(flashAt)) {
          const data = cue.synth(c.sampleRate);
          const b = c.createBuffer(1, data.length, c.sampleRate);
          b.getChannelData(0).set(data);
          const src = c.createBufferSource();
          src.buffer = b;
          const g = c.createGain();
          g.gain.value = cue.gain * 0.9;
          src.connect(g).connect(c.destination);
          src.start(t0 + cue.at);
        }
        report(c.state === 'running' ? 'tocando (Web Audio)' : 'bloqueado', err ?? c.state);
      };
      c.resume().then(go, () => report('bloqueado', err));
    } catch (e) {
      report('bloqueado', e);
    }
  };

  return {
    play() {
      try {
        // Safari 17+: trata o som como mídia que a pessoa pediu para ouvir
        const nav = navigator as unknown as { audioSession?: { type: string } };
        if (nav.audioSession) nav.audioSession.type = 'playback';
      } catch {}
      if (!audio) return webAudio();
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.then === 'function') p.then(() => report('tocando'), (e) => webAudio(e));
      else report('tocando');
    },
  };
}

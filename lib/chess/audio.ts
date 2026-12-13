// Board sounds: a short wooden knock when a piece lands, like the Lichess "standard" set.
// The Lichess standard files are not free to copy (lila COPYING.md lists them as non-free),
// so the knock is synthesised here: a burst of band-passed noise for the click of the piece
// plus a short low sine for the body of the board. No files, no network, no latency.

let audioCtx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noise && noise.sampleRate === ctx.sampleRate) return noise;
  const length = Math.floor(ctx.sampleRate * 0.12);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  noise = buffer;
  return buffer;
}

interface Knock {
  /** Centre of the click band in Hz: higher sounds harder and brighter. */
  click: number;
  /** Pitch of the board body in Hz. */
  body: number;
  gain: number;
  /** Seconds until the click has died away. */
  decay: number;
}

function knock(ctx: AudioContext, at: number, k: Knock): void {
  const out = ctx.createGain();
  out.gain.value = 0.9;
  const soften = ctx.createBiquadFilter();
  soften.type = 'lowpass';
  soften.frequency.value = 5200;
  soften.connect(out);
  out.connect(ctx.destination);

  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = k.click;
  band.Q.value = 1.3;
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.0001, at);
  clickGain.gain.exponentialRampToValueAtTime(k.gain, at + 0.002);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, at + k.decay);
  src.connect(band);
  band.connect(clickGain);
  clickGain.connect(soften);
  src.start(at);
  src.stop(at + k.decay + 0.01);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(k.body, at);
  osc.frequency.exponentialRampToValueAtTime(k.body * 0.7, at + k.decay * 1.6);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.0001, at);
  bodyGain.gain.exponentialRampToValueAtTime(k.gain * 0.55, at + 0.003);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + k.decay * 1.6);
  osc.connect(bodyGain);
  bodyGain.connect(soften);
  osc.start(at);
  osc.stop(at + k.decay * 1.6 + 0.01);
}

function play(knocks: Array<[number, Knock]>): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.005;
    for (const [offset, k] of knocks) knock(ctx, now + offset, k);
  } catch {
    // Audio is a nicety; never let it break a move.
  }
}

const SOUND_URLS: Record<'move' | 'capture' | 'error', string> = {
  move: 'https://lichess1.org/assets/sound/standard/Move.mp3',
  capture: 'https://lichess1.org/assets/sound/standard/Capture.mp3',
  error: 'https://lichess1.org/assets/sound/standard/Error.mp3',
};

const decodedBuffers = new Map<string, AudioBuffer>();
const pendingLoads = new Map<string, Promise<void>>();

function loadSample(ctx: AudioContext, key: 'move' | 'capture' | 'error'): void {
  if (decodedBuffers.has(key) || pendingLoads.has(key) || typeof fetch === 'undefined') return;
  const p = fetch(SOUND_URLS[key])
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((buf) => (buf ? ctx.decodeAudioData(buf) : null))
    .then((decoded) => {
      if (decoded) decodedBuffers.set(key, decoded);
    })
    .catch(() => {})
    .finally(() => {
      pendingLoads.delete(key);
    });
  pendingLoads.set(key, p);
}

function playSampleOrFallback(
  key: 'move' | 'capture' | 'error',
  fallback: Array<[number, Knock]>,
  volume = 0.75
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    // Preload all standard samples on first interaction
    loadSample(ctx, 'move');
    loadSample(ctx, 'capture');
    loadSample(ctx, 'error');

    const buf = decodedBuffers.get(key);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = volume;
      src.connect(g);
      g.connect(ctx.destination);
      src.start();
      return;
    }
    const now = ctx.currentTime + 0.005;
    for (const [offset, k] of fallback) knock(ctx, now + offset, k);
  } catch {
    // Audio is a nicety; never let it break a move.
  }
}

/** A piece placed on an empty square. */
export function playMoveSound(): void {
  playSampleOrFallback('move', [[0, { click: 900, body: 140, gain: 0.45, decay: 0.04 }]]);
}

/** A piece taking another: a brighter, double knock. */
export function playCaptureSound(): void {
  playSampleOrFallback('capture', [
    [0, { click: 1400, body: 180, gain: 0.45, decay: 0.03 }],
    [0.04, { click: 900, body: 140, gain: 0.55, decay: 0.05 }],
  ]);
}

/** Lichess plays the plain move sound for a check; kept as a name for callers. */
export function playCheckSound(): void {
  playMoveSound();
}

/** A dull, low thud for a move the board refused. */
export function playErrorSound(): void {
  playSampleOrFallback('error', [[0, { click: 450, body: 95, gain: 0.35, decay: 0.07 }]], 0.55);
}

/** Counts pieces in the board part of a FEN. */
export function pieceCount(fen: string): number {
  const board = fen.split(' ')[0] ?? '';
  let n = 0;
  for (const ch of board) if (/[prnbqk]/i.test(ch)) n++;
  return n;
}

/** Which sound a change of position should make: a capture when exactly one piece left the board. */
export function soundForChange(prevFen: string, nextFen: string): 'move' | 'capture' | null {
  if (prevFen.split(' ')[0] === nextFen.split(' ')[0]) return null;
  return pieceCount(prevFen) - pieceCount(nextFen) === 1 ? 'capture' : 'move';
}

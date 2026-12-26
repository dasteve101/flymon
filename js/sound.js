import { save } from './save.js';
let ctx, engine, engineGain, noiseBuf;

export function unlockSound() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  engine = ctx.createBufferSource();
  engine.buffer = noiseBuf; engine.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 380;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engine.connect(filter).connect(engineGain).connect(ctx.destination);
  engine.start();
}
export function engineSound(level) {
  if (ctx) engineGain.gain.setTargetAtTime(save.muted ? 0 : level * 0.09, ctx.currentTime, 0.1);
}
function tone(from, to, time, type = 'sine', vol = 0.15, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + time);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + time);
}
function noise(time, freq, vol) {
  const t = ctx.currentTime;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + time);
  s.connect(f).connect(g).connect(ctx.destination);
  s.start(t, 0, time);
}
const notes = (list, gap, type, vol) => list.forEach((f, i) => tone(f, f, 0.22, type, vol, i * gap));
let coinStep = 0, coinTime = 0;
const SOUNDS = {
  coin() {
    coinStep = ctx.currentTime - coinTime < 0.4 ? Math.min(coinStep + 1, 12) : 0;
    coinTime = ctx.currentTime;
    const f = 880 * Math.pow(2, coinStep / 24);
    tone(f, f * 1.5, 0.09, 'triangle', 0.09);
  },
  throw: () => tone(300, 900, 0.16, 'triangle', 0.14),
  miss: () => tone(320, 140, 0.25, 'square', 0.05),
  catch: () => notes([660, 880, 1320], 0.09, 'triangle', 0.16),
  power: () => notes([520, 780], 0.07, 'square', 0.06),
  shield: () => { noise(0.25, 5000, 0.25); tone(1400, 300, 0.3, 'triangle', 0.15); },
  crash: () => { noise(0.8, 900, 0.6); tone(160, 40, 0.6, 'sawtooth', 0.15); },
  smash: () => noise(0.25, 1500, 0.35),
  zap: () => tone(1200, 400, 0.14, 'sawtooth', 0.05),
  win: () => notes([523, 659, 784, 1047, 1319], 0.12, 'triangle', 0.18),
  click: () => tone(600, 800, 0.06, 'triangle', 0.1),
  evolve: () => notes([392, 523, 659, 784, 1047, 1568], 0.08, 'square', 0.06),
  no: () => tone(200, 150, 0.15, 'square', 0.06),
};
export function play(name) { if (ctx && !save.muted) SOUNDS[name](); }

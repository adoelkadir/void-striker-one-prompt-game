// synth-audio.mjs — renders the video's music + SFX bed as a WAV, fully synthesised.
// A driving A-minor synthwave loop (bass, arpeggio, kick, hats, pad) with laser and
// explosion stingers under the gameplay section. No audio files, no samples.
//   node synth-audio.mjs <out.wav> <seconds>
import { writeFileSync } from 'node:fs';

const SR = 44100;
const DUR = parseFloat(process.argv[3] || '41.5');
const N = Math.floor(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);

const BPM = 116, beat = 60 / BPM, bar = beat * 4;
// Chord roots (Hz): Am, F, C, G — one bar each, looping.
const chords = [
  { root: 110.00, notes: [220.00, 261.63, 329.63] },  // Am
  { root: 87.31,  notes: [174.61, 220.00, 261.63] },  // F
  { root: 130.81, notes: [261.63, 329.63, 392.00] },  // C
  { root: 98.00,  notes: [196.00, 246.94, 293.66] }   // G
];
const add = (buf, i, v) => { if (i >= 0 && i < N) buf[i] += v; };
function env(t, a, d) { return t < a ? t / a : Math.max(0, 1 - (t - a) / d); }

function tone(freq, t0, dur, type, vol, pan = 0, slideTo = null) {
  const start = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = slideTo ? freq + (slideTo - freq) * (i / len) : freq;
    ph += 2 * Math.PI * f / SR;
    let v = 0;
    if (type === 'square') v = Math.sign(Math.sin(ph)) * 0.6;
    else if (type === 'saw') v = ((ph / Math.PI) % 2) - 1;
    else v = Math.sin(ph);
    v *= vol * env(t, 0.008, dur);
    add(L, start + i, v * (1 - Math.max(0, pan)));
    add(R, start + i, v * (1 + Math.min(0, pan)));
  }
}
function noiseHit(t0, dur, vol, cutoffSweep) {
  const start = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const w = Math.random() * 2 - 1;
    const k = Math.max(0.02, cutoffSweep * (1 - t / dur));
    lp += k * (w - lp);
    const v = lp * vol * env(t, 0.004, dur);
    add(L, start + i, v); add(R, start + i, v);
  }
}

const bars = Math.ceil(DUR / bar);
for (let b = 0; b < bars; b++) {
  const ch = chords[b % 4], t0 = b * bar;
  // pad: two detuned saws through a slow envelope (kept quiet, stereo-wide)
  for (const f of ch.notes) {
    tone(f, t0, bar, 'saw', 0.028, -0.3);
    tone(f * 1.004, t0, bar, 'saw', 0.028, 0.3);
  }
  // bass: 8th-note pulse on the root
  for (let e = 0; e < 8; e++) tone(ch.root, t0 + e * beat / 2, beat / 2.4, 'square', 0.11, 0);
  // arpeggio: 16ths cycling the chord tones + octave
  const arp = [ch.notes[0], ch.notes[1], ch.notes[2], ch.notes[1] * 2];
  for (let s = 0; s < 16; s++) tone(arp[s % 4], t0 + s * beat / 4, beat / 5, 'square', 0.045, (s % 2 ? 0.25 : -0.25));
  // kick on quarters, hats on off-8ths
  for (let q = 0; q < 4; q++) tone(120, t0 + q * beat, 0.16, 'sine', 0.5, 0, 42);
  for (let e = 0; e < 8; e++) noiseHit(t0 + e * beat / 2 + beat / 4, 0.05, 0.05, 0.9);
}
// Intro riser + title stabs
tone(110, 0.0, 2.6, 'saw', 0.05, 0, 440);
tone(440, 0.45, 0.5, 'square', 0.10); tone(554, 1.15, 0.5, 'square', 0.10); tone(659, 1.85, 0.7, 'square', 0.12);
// Gameplay SFX bed (roughly the gameplay window of the edit): lasers + booms.
for (let t = 17.5; t < 33.5; t += 0.32 + Math.random() * 0.3) tone(920 + Math.random() * 160, t, 0.09, 'square', 0.05, Math.random() * 0.8 - 0.4, 240);
for (let t = 18.6; t < 33.5; t += 1.7 + Math.random() * 1.3) { noiseHit(t, 0.4, 0.16, 0.5); tone(150, t, 0.35, 'sine', 0.2, 0, 40); }
// Power-up sparkle + end-card whoosh into the finale
[880, 1108, 1318, 1760].forEach((f, i) => tone(f, 30.8 + i * 0.09, 0.22, 'square', 0.06));
noiseHit(35.2, 0.7, 0.10, 0.25);
tone(220, 36.2, 2.8, 'sine', 0.12, 0, 220.5);

// Master: soft clip + overall fade out at the very end.
for (let i = 0; i < N; i++) {
  const fade = i > N - SR * 1.2 ? (N - i) / (SR * 1.2) : 1;
  L[i] = Math.tanh(L[i] * 1.1) * 0.8 * fade;
  R[i] = Math.tanh(R[i] * 1.1) * 0.8 * fade;
}
// Encode 16-bit PCM WAV.
const out = Buffer.alloc(44 + N * 4);
out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVE', 8);
out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22);
out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34);
out.write('data', 36); out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  out.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
  out.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
}
writeFileSync(process.argv[2], out);
console.log('wrote', process.argv[2], DUR + 's', (out.length / 1048576).toFixed(1) + 'MB');

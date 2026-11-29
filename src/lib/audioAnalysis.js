// Fully client-side audio analysis: chroma extraction (FFT), Krumhansl-Schmuckler
// key detection, Camelot mapping, and beat/BPM estimation via onset autocorrelation.
// No external services, no API keys, no AI guesses — pure signal processing.

export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// Krumhansl-Kessler key profiles, indexed from the tonic (scale degree I = index 0).
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

// Camelot wheel codes. tonic pitch class (C=0 ... B=11) -> number.
const MAJOR_CAMELOT = { 0: 8, 7: 9, 2: 10, 9: 11, 4: 12, 11: 1, 6: 2, 1: 3, 8: 4, 3: 5, 10: 6, 5: 7 };
const MINOR_CAMELOT = { 9: 8, 4: 9, 11: 10, 6: 11, 1: 12, 8: 1, 3: 2, 10: 3, 5: 4, 0: 5, 7: 6, 2: 7 };

// Iterative radix-2 Cooley-Tukey FFT. re/im are mutated in place; length must be power of 2.
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wpr = Math.cos(ang);
    const wpi = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let wr = 1;
      let wi = 0;
      for (let k = 0; k < half; k++) {
        const ar = re[i + k];
        const ai = im[i + k];
        const xr = re[i + k + half];
        const xi = im[i + k + half];
        const br = xr * wr - xi * wi;
        const bi = xr * wi + xi * wr;
        re[i + k] = ar + br;
        im[i + k] = ai + bi;
        re[i + k + half] = ar - br;
        im[i + k + half] = ai - bi;
        const nwr = wr * wpr - wi * wpi;
        wi = wr * wpi + wi * wpr;
        wr = nwr;
      }
    }
  }
}

function hannWindow(N) {
  const w = new Float32Array(N);
  for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  return w;
}

// Mix multichannel PCM into a single mono Float32Array.
function toMono(audioBuffer) {
  const ch = audioBuffer.numberOfChannels;
  const len = audioBuffer.length;
  if (ch === 1) return audioBuffer.getChannelData(0).slice();
  const out = new Float32Array(len);
  for (let c = 0; c < ch; c++) {
    const data = audioBuffer.getChannelData(c);
    for (let i = 0; i < len; i++) out[i] += data[i] / ch;
  }
  return out;
}

// Accumulate a 12-bin chroma vector from the magnitude spectrum of each frame.
async function computeChroma(mono, sampleRate, onProgress) {
  const N = 4096;
  const hop = 2048;
  const window = hannWindow(N);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const chroma = new Array(12).fill(0);
  const totalFrames = Math.max(1, Math.floor((mono.length - N) / hop));
  const refFreq = 440; // A4 -> pitch class 9 (A)
  const minFreq = 55; // A1
  const maxFreq = 5000;

  for (let frame = 0; frame < totalFrames; frame++) {
    const start = frame * hop;
    for (let i = 0; i < N; i++) {
      re[i] = mono[start + i] * window[i];
      im[i] = 0;
    }
    fft(re, im);

    for (let k = 1; k < N / 2; k++) {
      const freq = (k * sampleRate) / N;
      if (freq < minFreq || freq > maxFreq) continue;
      const mag = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
      // Pitch class from frequency: MIDI = 69 + 12*log2(f/440), mod 12 -> C=0..B=11.
      const midi = 69 + 12 * Math.log2(freq / refFreq);
      const pc = ((Math.round(midi) % 12) + 12) % 12;
      chroma[pc] += mag;
    }

    if ((frame & 31) === 0) {
      if (onProgress) onProgress(frame / totalFrames);
      await new Promise((r) => setTimeout(r, 0)); // yield to keep UI responsive
    }
  }
  if (onProgress) onProgress(1);
  return chroma;
}

function pearson(a, b) {
  const n = a.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma;
    const xb = b[i] - mb;
    num += xa * xb;
    da += xa * xa;
    db += xb * xb;
  }
  const den = Math.sqrt(da * db);
  return den === 0 ? 0 : num / den;
}

// Rotate a 12-element profile so index 0 lands at position `shift`.
function rotate(profile, shift) {
  const out = new Array(12);
  for (let i = 0; i < 12; i++) out[(i + shift) % 12] = profile[i];
  return out;
}

function detectKey(chroma) {
  let best = { score: -Infinity };
  const scores = [];
  for (let tonic = 0; tonic < 12; tonic++) {
    const maj = pearson(chroma, rotate(MAJOR_PROFILE, tonic));
    const min = pearson(chroma, rotate(MINOR_PROFILE, tonic));
    scores.push({ tonic, mode: "major", score: maj });
    scores.push({ tonic, mode: "minor", score: min });
    if (maj > best.score) best = { tonic, mode: "major", score: maj };
    if (min > best.score) best = { tonic, mode: "minor", score: min };
  }
  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];
  const second = scores[1];
  // Confidence blends the absolute correlation strength with the margin over the runner-up.
  const strength = Math.max(0, Math.min(1, top.score));
  const margin = Math.max(0, Math.min(1, (top.score - second.score) * 3));
  const confidence = Math.round((strength * 0.6 + margin * 0.4) * 100);
  return {
    tonic: top.tonic,
    mode: top.mode,
    score: top.score,
    confidence,
  };
}

function camelotCode(tonic, mode) {
  const num = (mode === "major" ? MAJOR_CAMELOT : MINOR_CAMELOT)[tonic];
  const letter = mode === "major" ? "B" : "A";
  return { number: num, letter, code: `${num}${letter}` };
}

// Compatible keys on the Camelot wheel: same number (relative), +1 and -1.
function camelotNeighbors(code) {
  const num = code.number;
  const up = num === 12 ? 1 : num + 1;
  const down = num === 1 ? 12 : num - 1;
  const sameLetter = code.letter;
  const otherLetter = sameLetter === "A" ? "B" : "A";
  return [
    { code: `${num}${otherLetter}`, rel: otherLetter === "B" ? "Relative major" : "Relative minor" },
    { code: `${up}${sameLetter}`, rel: "+1" },
    { code: `${down}${sameLetter}`, rel: "−1" },
  ];
}

export function codeToKey(code) {
  const num = parseInt(code, 10);
  const letter = code.slice(-1);
  const map = letter === "B" ? invertMap(MAJOR_CAMELOT) : invertMap(MINOR_CAMELOT);
  const tonic = map[num];
  return `${NOTE_NAMES[tonic]} ${letter === "B" ? "Major" : "Minor"}`;
}

function invertMap(m) {
  const out = {};
  Object.keys(m).forEach((k) => (out[m[k]] = parseInt(k, 10)));
  return out;
}

// BPM via autocorrelation of an onset (positive energy-difference) envelope.
function detectBPM(mono, sampleRate) {
  const targetRate = 11025;
  const step = Math.max(1, Math.round(sampleRate / targetRate));
  const down = [];
  for (let i = 0; i < mono.length; i += step) down.push(mono[i]);
  const sr = sampleRate / step;

  const hop = 256;
  const env = [];
  for (let i = 0; i + hop < down.length; i += hop) {
    let s = 0;
    for (let j = 0; j < hop; j++) s += down[i + j] * down[i + j];
    env.push(Math.sqrt(s / hop));
  }
  if (env.length < 8) return null;
  const envSr = sr / hop;

  const onset = env.map((v, i) => (i ? Math.max(0, v - env[i - 1]) : 0));
  const minBPM = 60;
  const maxBPM = 200;
  const minLag = Math.max(2, Math.floor((envSr * 60) / maxBPM));
  const maxLag = Math.floor((envSr * 60) / minBPM);

  let bestLag = 0;
  let bestVal = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i + lag < onset.length; i++) sum += onset[i] * onset[i + lag];
    if (sum > bestVal) {
      bestVal = sum;
      bestLag = lag;
    }
  }
  if (!bestLag) return null;
  let bpm = (envSr * 60) / bestLag;
  // Fold extreme values into a musically plausible range.
  while (bpm < 70) bpm *= 2;
  while (bpm > 180) bpm /= 2;
  return Math.round(bpm);
}


/**
 * Build a compact logarithmic spectrum from evenly spaced frames.
 * Values are relative magnitudes for visual comparison, not calibrated SPL.
 */
function computeSpectrum(mono, sampleRate) {
  const N = 4096;
  const window = hannWindow(N);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const bands = 48;
  const minHz = 30;
  const maxHz = Math.min(16000, sampleRate / 2);
  const sums = new Array(bands).fill(0);
  const frameCount = Math.min(32, Math.max(1, Math.floor(mono.length / N)));
  let usedFrames = 0;

  for (let frame = 0; frame < frameCount; frame++) {
    const start = Math.floor((frame / Math.max(1, frameCount - 1)) * Math.max(0, mono.length - N));
    for (let i = 0; i < N; i++) {
      re[i] = (mono[start + i] || 0) * window[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let band = 0; band < bands; band++) {
      const fraction = band / (bands - 1);
      const frequency = minHz * Math.pow(maxHz / minHz, fraction);
      const bin = Math.max(1, Math.min(N / 2 - 1, Math.round((frequency * N) / sampleRate)));
      sums[band] += Math.hypot(re[bin], im[bin]);
    }
    usedFrames++;
  }

  const peak = Math.max(...sums, 0.000001);
  return sums.map((value, index) => ({
    frequency: Math.round(minHz * Math.pow(maxHz / minHz, index / (bands - 1))),
    magnitude: value / Math.max(1, usedFrames) / peak,
  }));
}

function computeLevelMetrics(mono) {
  let sumSquares = 0;
  let peak = 0;
  for (let i = 0; i < mono.length; i++) {
    const value = Math.abs(mono[i]);
    sumSquares += value * value;
    if (value > peak) peak = value;
  }
  const rms = Math.sqrt(sumSquares / Math.max(1, mono.length));
  return {
    peakDbfs: peak > 0 ? 20 * Math.log10(peak) : -Infinity,
    rmsDbfs: rms > 0 ? 20 * Math.log10(rms) : -Infinity,
    crestFactorDb: peak > 0 && rms > 0 ? 20 * Math.log10(peak / rms) : null,
  };
}

// Downsample the mono buffer into min/max peak pairs for waveform rendering.
function computePeaks(mono, buckets) {
  const peaks = new Array(buckets);
  const blockSize = Math.floor(mono.length / buckets) || 1;
  for (let b = 0; b < buckets; b++) {
    let min = 1;
    let max = -1;
    const start = b * blockSize;
    for (let i = 0; i < blockSize; i++) {
      const v = mono[start + i];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    peaks[b] = { min, max };
  }
  return peaks;
}

export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export async function analyzeAudioFile(file, { onProgress } = {}) {
  if (!file) throw new Error("No file provided.");
  if (!file.type.startsWith("audio/") && !/\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(file.name)) {
    throw new Error("Please choose an audio file (MP3, WAV, OGG, M4A, FLAC…).");
  }

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) throw new Error("Your browser does not support the Web Audio API.");

  const arrayBuffer = await file.arrayBuffer();
  const audioContext = new AC();
  let audioBuffer;
  try {
    audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
  } catch (err) {
    audioContext.close();
    throw new Error("Could not decode this audio file. Try a different format.");
  }
  audioContext.close();

  const mono = toMono(audioBuffer);
  if (onProgress) onProgress(0.02);

  const chroma = await computeChroma(mono, audioBuffer.sampleRate, (p) => {
    if (onProgress) onProgress(0.02 + p * 0.85);
  });

  const total = chroma.reduce((a, b) => a + b, 0);
  if (total <= 0) throw new Error("The audio appears to be silent — no key could be detected.");

  const key = detectKey(chroma);
  const camelot = camelotCode(key.tonic, key.mode);
  const bpm = detectBPM(mono, audioBuffer.sampleRate);
  const peaks = computePeaks(mono, 600);
  const spectrum = computeSpectrum(mono, audioBuffer.sampleRate);
  const levels = computeLevelMetrics(mono);
  const normalizedChroma = chroma.map((v) => v / (Math.max(...chroma) || 1));

  return {
    keyName: `${NOTE_NAMES[key.tonic]} ${key.mode === "major" ? "Major" : "Minor"}`,
    tonic: key.tonic,
    mode: key.mode,
    confidence: key.confidence,
    camelot,
    compatibleKeys: camelotNeighbors(camelot),
    chroma: normalizedChroma,
    chromaRaw: chroma,
    bpm,
    peaks,
    spectrum,
    levels,
    duration: audioBuffer.duration,
    sampleRate: audioBuffer.sampleRate,
    channels: audioBuffer.numberOfChannels,
    format: (file.name.split(".").pop() || "audio").toUpperCase(),
    formatTime,
    codeToKey,
  };
}
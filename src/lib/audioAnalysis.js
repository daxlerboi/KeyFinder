import { analyzeTempo } from "./tempoAnalysis";
import { detectSilenceBounds } from "./silenceAnalysis";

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

// Chroma-template chord estimation. These are heuristic labels, not polyphonic transcription.
function detectChord(chroma) {
  const rootNames = NOTE_NAMES;
  const norm = Math.sqrt(chroma.reduce((sum, value) => sum + value * value, 0)) || 1;
  const templates = [];
  for (let root = 0; root < 12; root++) {
    for (const quality of [{ suffix: "", third: 4 }, { suffix: "m", third: 3 }]) {
      const template = new Array(12).fill(0.08);
      template[root] = 1;
      template[(root + quality.third) % 12] = 0.78;
      template[(root + 7) % 12] = 0.68;
      const templateNorm = Math.sqrt(template.reduce((sum, value) => sum + value * value, 0));
      const score = template.reduce((sum, value, index) => sum + value * chroma[index], 0) / (templateNorm * norm);
      templates.push({ name: rootNames[root] + quality.suffix, root, quality: quality.suffix ? "minor" : "major", score });
    }
  }
  templates.sort((a, b) => b.score - a.score);
  const top = templates[0];
  const second = templates[1];
  return {
    name: top.score < 0.28 ? "N.C." : top.name,
    root: top.root,
    quality: top.quality,
    confidence: Math.round(Math.max(0, Math.min(100, (top.score - second.score) * 450 + top.score * 30))),
  };
}

function readAnalysisSettings() {
  const defaults = { minBpm: 70, maxBpm: 190, preferFullTempo: true, phraseBars: 8 };
  if (typeof window === "undefined") return defaults;
  try {
    const saved = JSON.parse(window.localStorage.getItem("keyfinder-analysis-settings") || "{}");
    const minBpm = Math.max(40, Math.min(200, Number(saved.minBpm) || defaults.minBpm));
    const maxBpm = Math.max(minBpm + 10, Math.min(260, Number(saved.maxBpm) || defaults.maxBpm));
    const phraseBars = [8, 16, 32].includes(Number(saved.phraseBars)) ? Number(saved.phraseBars) : defaults.phraseBars;
    return { minBpm, maxBpm, preferFullTempo: saved.preferFullTempo !== false, phraseBars };
  } catch { return defaults; }
}

function computePhraseGuide(mono, sampleRate, bpm, phraseBars = 8) {
  if (!Number.isFinite(bpm) || bpm <= 0) return [];
  const phraseSeconds = phraseBars * 4 * 60 / bpm;
  if (!Number.isFinite(phraseSeconds) || phraseSeconds <= 0) return [];
  const duration = mono.length / sampleRate;
  const phrases = [];
  for (let start = 0, index = 0; start < duration && index < 256; start += phraseSeconds, index++) {
    const from = Math.floor(start * sampleRate);
    const to = Math.min(mono.length, Math.floor((start + phraseSeconds) * sampleRate));
    if (to <= from) continue;
    let energy = 0;
    for (let i = from; i < to; i++) energy += mono[i] * mono[i];
    const rms = Math.sqrt(energy / (to - from));
    phrases.push({ index: index + 1, start, end: Math.min(duration, start + phraseSeconds), startBar: index * phraseBars + 1, endBar: (index + 1) * phraseBars, rms });
  }
  const maxRms = Math.max(...phrases.map((item) => item.rms), 1e-9);
  return phrases.map((item) => {
    const energy = Math.round(item.rms / maxRms * 100);
    return { ...item, energy, level: energy >= 72 ? "high" : energy >= 38 ? "medium" : "low" };
  });
}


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

// Build a tuning-corrected 36-bin pitch-class profile and collapse it to 12-bin chroma.
async function computeChroma(mono, sampleRate, onProgress) {
  const N = 4096;
  const hop = 2048;
  const window = hannWindow(N);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const hpcp = new Array(36).fill(0);
  const durationSeconds = mono.length / sampleRate;
  const segmentHopSeconds = 8;
  const segmentWindowSeconds = 16;
  const segmentCount = Math.max(1, Math.ceil(durationSeconds / segmentHopSeconds));
  const segmentHpcps = Array.from({ length: segmentCount }, () => new Array(36).fill(0));
  const segmentFrameCounts = new Array(segmentCount).fill(0);
  const totalFrames = Math.max(1, Math.floor(Math.max(0, mono.length - 1) / hop) + 1);
  const refFreq = 440;
  const minFreq = 55;
  const maxFreq = 5000;
  let tuningTotal = 0;
  let tuningWeight = 0;

  for (let frame = 0; frame < totalFrames; frame++) {
    const start = frame * hop;
    for (let i = 0; i < N; i++) {
      re[i] = (mono[start + i] || 0) * window[i];
      im[i] = 0;
    }
    fft(re, im);

    // Estimate frame tuning as a magnitude-weighted circular mean of pitch deviations.
    let tuneSin = 0, tuneCos = 0, tuneWeight = 0;
    for (let k = 1; k < N / 2; k++) {
      const freq = (k * sampleRate) / N;
      if (freq < 100 || freq > 3000) continue;
      const magnitude = Math.hypot(re[k], im[k]);
      if (magnitude <= 1e-8) continue;
      const midi = 69 + 12 * Math.log2(freq / refFreq);
      const deviation = (midi - Math.round(midi)) * 100;
      const angle = deviation * 2 * Math.PI / 100;
      tuneSin += Math.sin(angle) * magnitude;
      tuneCos += Math.cos(angle) * magnitude;
      tuneWeight += magnitude;
    }
    const frameTuning = tuneWeight > 0
      ? Math.max(-50, Math.min(50, Math.atan2(tuneSin, tuneCos) * 100 / (2 * Math.PI)))
      : 0;
    if (tuneWeight > 0) {
      tuningTotal += frameTuning * tuneWeight;
      tuningWeight += tuneWeight;
    }

    const time = start / sampleRate;
    const segmentIndex = Math.min(segmentCount - 1, Math.floor(time / segmentHopSeconds));
    for (let k = 1; k < N / 2; k++) {
      const freq = (k * sampleRate) / N;
      if (freq < minFreq || freq > maxFreq) continue;
      const magnitude = Math.hypot(re[k], im[k]);
      const midi = 69 + 12 * Math.log2(freq / refFreq) - frameTuning / 100;
      const pitchPosition = (((midi % 12) + 12) % 12) * 3;
      const lower = Math.floor(pitchPosition) % 36;
      const upper = (lower + 1) % 36;
      const fraction = pitchPosition - Math.floor(pitchPosition);
      const lowEnergy = magnitude * (1 - fraction);
      const highEnergy = magnitude * fraction;
      hpcp[lower] += lowEnergy;
      hpcp[upper] += highEnergy;
      segmentHpcps[segmentIndex][lower] += lowEnergy;
      segmentHpcps[segmentIndex][upper] += highEnergy;
      if (segmentIndex > 0) {
        segmentHpcps[segmentIndex - 1][lower] += lowEnergy;
        segmentHpcps[segmentIndex - 1][upper] += highEnergy;
      }
    }
    segmentFrameCounts[segmentIndex]++;
    if (segmentIndex > 0) segmentFrameCounts[segmentIndex - 1]++;

    if ((frame & 31) === 0) {
      if (onProgress) onProgress(frame / totalFrames);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  const collapseHpcp = (profile) => Array.from({ length: 12 }, (_, note) =>
    profile[note * 3] + profile[note * 3 + 1] + profile[note * 3 + 2]
  );
  const chroma = collapseHpcp(hpcp);
  if (onProgress) onProgress(1);
  const keyTimeline = [];
  const chordTimeline = [];
  for (let index = 0; index < segmentCount; index++) {
    if (segmentFrameCounts[index] < 128) continue;
    const segmentChroma = collapseHpcp(segmentHpcps[index]);
    const segmentTotal = segmentChroma.reduce((sum, value) => sum + value, 0);
    if (segmentTotal <= 0) continue;
    const detected = detectKey(segmentChroma);
    const segmentCamelot = camelotCode(detected.tonic, detected.mode);
    const chord = detectChord(segmentChroma);
    const segmentStart = index * segmentHopSeconds;
    keyTimeline.push({
      start: segmentStart,
      end: Math.min(durationSeconds, segmentStart + segmentWindowSeconds),
      keyName: NOTE_NAMES[detected.tonic] + (detected.mode === "major" ? " Major" : " Minor"),
      camelot: segmentCamelot.code,
      confidence: detected.confidence,
      alternatives: detected.candidates,
    });
    chordTimeline.push({
      start: segmentStart,
      end: Math.min(durationSeconds, segmentStart + segmentWindowSeconds),
      chord: chord.name,
      confidence: chord.confidence,
    });
  }
  const hpcpPeak = Math.max(...hpcp, 1e-9);
  return {
    chroma,
    hpcp: hpcp.map((value) => value / hpcpPeak),
    tuningCents: tuningWeight > 0 ? Math.round(tuningTotal / tuningWeight * 10) / 10 : 0,
    keyTimeline,
    chordTimeline,
  };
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
    candidates: scores.slice(0, 5).map((item) => ({
      keyName: NOTE_NAMES[item.tonic] + (item.mode === "major" ? " Major" : " Minor"),
      score: Math.round(item.score * 1000) / 1000,
    })),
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
      const lowerFraction = Math.max(0, (band - 0.5) / (bands - 1));
      const upperFraction = Math.min(1, (band + 0.5) / (bands - 1));
      const lowerHz = minHz * Math.pow(maxHz / minHz, lowerFraction);
      const upperHz = minHz * Math.pow(maxHz / minHz, upperFraction);
      const firstBin = Math.max(1, Math.ceil((lowerHz * N) / sampleRate));
      const lastBin = Math.min(N / 2 - 1, Math.max(firstBin, Math.floor((upperHz * N) / sampleRate)));
      let bandEnergy = 0;
      let binCount = 0;
      for (let bin = firstBin; bin <= lastBin; bin++) {
        bandEnergy += Math.hypot(re[bin], im[bin]);
        binCount++;
      }
      sums[band] += bandEnergy / Math.max(1, binCount);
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
  for (let b = 0; b < buckets; b++) {
    const start = Math.floor((b * mono.length) / buckets);
    const end = Math.floor(((b + 1) * mono.length) / buckets);
    let min = 0, max = 0;
    if (start < end) {
      min = Infinity;
      max = -Infinity;
      for (let i = start; i < end; i++) {
        const v = mono[i];
        if (v < min) min = v;
        if (v > max) max = v;
      }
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

export async function analyzeAudioFile(file, { onProgress, settings } = {}) {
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

  const chromaResult = await computeChroma(mono, audioBuffer.sampleRate, (p) => {
    if (onProgress) onProgress(0.02 + p * 0.85);
  });
  const chroma = chromaResult.chroma;

  const total = chroma.reduce((a, b) => a + b, 0);
  if (total <= 0) throw new Error("The audio appears to be silent — no key could be detected.");

  const key = detectKey(chroma);
  const camelot = camelotCode(key.tonic, key.mode);
  const analysisSettings = { ...readAnalysisSettings(), ...(settings || {}) };
  const tempo = analyzeTempo(mono, audioBuffer.sampleRate, analysisSettings);
  const bpm = tempo.bpm;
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
    hpcp: chromaResult.hpcp,
    tuningCents: chromaResult.tuningCents,
    silence: detectSilenceBounds(mono, audioBuffer.sampleRate),
    keyTimeline: chromaResult.keyTimeline,
    keyCandidates: key.candidates,
    chordTimeline: chromaResult.chordTimeline,
    phraseGuide: computePhraseGuide(mono, audioBuffer.sampleRate, bpm, analysisSettings.phraseBars),
    analysisSettings,
    bpm,
    beatConfidence: tempo.confidence,
    beatOffset: tempo.beatOffset,
    beatTimes: tempo.beatTimes,
    transientTimes: tempo.transientTimes || [],
    bpmCandidates: tempo.candidates,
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
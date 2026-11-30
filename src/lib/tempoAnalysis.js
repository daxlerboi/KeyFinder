/**
 * Lightweight, browser-safe tempo and beat-grid estimator.
 * Original bounded implementation using RMS onset strength, autocorrelation
 * and phase alignment. It is not a port of another project's source code.
 */
export function analyzeTempo(mono, sampleRate, options = {}) {
  if (!mono || mono.length < 2048 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return { bpm: null, confidence: 0, beatOffset: 0, beatTimes: [], transientTimes: [], candidates: [] };
  }
  const targetRate = 22050;
  const hopSamples = Math.max(1, Math.round(sampleRate * 256 / targetRate));
  const envelopeRate = sampleRate / hopSamples;
  const frameCount = Math.floor(mono.length / hopSamples);
  if (frameCount < 8) return { bpm: null, confidence: 0, beatOffset: 0, beatTimes: [], transientTimes: [], candidates: [] };

  const rms = new Float32Array(frameCount);
  for (let frame = 0; frame < frameCount; frame++) {
    const start = frame * hopSamples;
    const end = Math.min(mono.length, start + hopSamples);
    let energy = 0;
    for (let i = start; i < end; i++) energy += mono[i] * mono[i];
    rms[frame] = Math.sqrt(energy / Math.max(1, end - start));
  }

  const onset = new Float32Array(frameCount);
  let onsetPeak = rms[0];
  onset[0] = rms[0];
  for (let i = 1; i < frameCount; i++) {
    onset[i] = Math.max(0, rms[i] - rms[i - 1]);
    if (onset[i] > onsetPeak) onsetPeak = onset[i];
  }
  if (onsetPeak <= 1e-8) return { bpm: null, confidence: 0, beatOffset: 0, beatTimes: [], transientTimes: [], candidates: [] };
  for (let i = 0; i < onset.length; i++) onset[i] /= onsetPeak;

  const minBpm = Math.max(40, Math.min(200, Number(options.minBpm) || 55));
  const maxBpm = Math.max(minBpm + 10, Math.min(260, Number(options.maxBpm) || 220));
  const minLag = Math.max(2, Math.floor(envelopeRate * 60 / maxBpm));
  const maxLag = Math.min(Math.floor(envelopeRate * 60 / minBpm), Math.floor(frameCount / 2));
  const correlations = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let dot = 0, leftEnergy = 0, rightEnergy = 0;
    for (let i = 0; i + lag < onset.length; i++) {
      const a = onset[i], b = onset[i + lag];
      dot += a * b;
      leftEnergy += a * a;
      rightEnergy += b * b;
    }
    correlations[lag] = dot / (Math.sqrt(leftEnergy * rightEnergy) + 1e-12);
  }

  const peaks = [];
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    const score = correlations[lag];
    if (score >= correlations[lag - 1] && score >= correlations[lag + 1] && score > 0) {
      peaks.push({ lag, bpm: envelopeRate * 60 / lag, score });
    }
  }
  if (!peaks.length) {
    for (let lag = minLag; lag <= maxLag; lag++) peaks.push({ lag, bpm: envelopeRate * 60 / lag, score: correlations[lag] });
  }
  // DJ-oriented prior: when the evidence is octave-ambiguous, prefer the
  // common full-tempo range while still returning slower alternatives.
  const tempoPrior = (bpm) => options.preferFullTempo === false ? 1 : (bpm >= 85 && bpm <= 190 ? 1.8 : 1);
  peaks.sort((a, b) => (b.score * tempoPrior(b.bpm)) - (a.score * tempoPrior(a.bpm)));

  const candidates = [];
  for (const peak of peaks) {
    if (peak.bpm < minBpm || peak.bpm > maxBpm) continue;
    if (candidates.every((candidate) => Math.abs(candidate.bpm - peak.bpm) > 3)) {
      candidates.push({ bpm: Math.round(peak.bpm * 10) / 10, score: Math.round(peak.score * 1000) / 1000 });
      if (candidates.length === 5) break;
    }
  }
  const best = peaks[0];
  if (!best || !Number.isFinite(best.bpm) || best.score <= 0) {
    return { bpm: null, confidence: 0, beatOffset: 0, beatTimes: [], transientTimes: [], candidates };
  }

  const left = correlations[best.lag - 1] || 0;
  const center = correlations[best.lag] || 0;
  const right = correlations[best.lag + 1] || 0;
  const curvature = left - 2 * center + right;
  const interpolation = curvature < -1e-9 ? Math.max(-0.5, Math.min(0.5, 0.5 * (left - right) / curvature)) : 0;
  const refinedLag = best.lag + interpolation;

  let bestPhase = 0, bestPhaseScore = -Infinity;
  for (let phase = 0; phase < best.lag; phase++) {
    let score = 0;
    for (let i = phase; i < onset.length; i += best.lag) score += onset[i];
    if (score > bestPhaseScore) { bestPhaseScore = score; bestPhase = phase; }
  }
  const beatOffset = bestPhase / envelopeRate;
  const duration = mono.length / sampleRate;
  const beatPeriod = refinedLag / envelopeRate;
  const beatTimes = [];
  for (let time = beatOffset; time < duration && beatTimes.length < 10000; time += beatPeriod) {
    beatTimes.push(Math.round(time * 1000) / 1000);
  }
  const transientTimes = [];
  const refractoryFrames = Math.max(1, Math.round(envelopeRate * 0.09));
  for (let i = 2; i < onset.length - 2 && transientTimes.length < 5000; i++) {
    const localMean = (onset[i - 2] + onset[i - 1] + onset[i + 1] + onset[i + 2]) / 4;
    if (onset[i] >= onset[i - 1] && onset[i] > onset[i + 1] && onset[i] > 0.18 && onset[i] > localMean * 1.45) {
      const time = i / envelopeRate;
      if (!transientTimes.length || (time - transientTimes[transientTimes.length - 1]) * envelopeRate >= refractoryFrames) {
        transientTimes.push(Math.round(time * 1000) / 1000);
      }
    }
  }
  const runnerUp = peaks.find((peak) => Math.abs(peak.lag - best.lag) > 2);
  const margin = runnerUp ? Math.max(0, best.score - runnerUp.score) : best.score;
  const confidence = Math.round(Math.max(0, Math.min(100, best.score * 65 + margin * 175)));
  return {
    bpm: Math.round((envelopeRate * 60 / refinedLag) * 10) / 10,
    confidence,
    beatOffset: Math.round(beatOffset * 1000) / 1000,
    beatTimes,
    transientTimes,
    candidates,
  };
}

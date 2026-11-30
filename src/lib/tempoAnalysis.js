/**
 * Browser-safe spectral-flux onset and tempo analysis.
 *
 * The implementation is an independent JavaScript design informed by public
 * Mixxx/aubio/Essentia algorithm descriptions. It does not copy their source.
 * Processing is downsampled to 11.025 kHz to keep mobile-browser cost bounded.
 */
const ANALYSIS_RATE = 11025;
const FFT_SIZE = 1024;
const HOP_SIZE = 256;

function resampleLinear(input, sourceRate, targetRate) {
  if (sourceRate === targetRate) return input;
  const length = Math.max(1, Math.floor(input.length * targetRate / sourceRate));
  const output = new Float32Array(length);
  const ratio = sourceRate / targetRate;
  for (let i = 0; i < length; i++) {
    const position = i * ratio;
    const left = Math.floor(position);
    const fraction = position - left;
    const a = input[Math.min(left, input.length - 1)] || 0;
    const b = input[Math.min(left + 1, input.length - 1)] || 0;
    output[i] = a + (b - a) * fraction;
  }
  return output;
}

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
  for (let size = 2; size <= n; size <<= 1) {
    const angle = -2 * Math.PI / size;
    const wrStep = Math.cos(angle);
    const wiStep = Math.sin(angle);
    const half = size >> 1;
    for (let start = 0; start < n; start += size) {
      let wr = 1, wi = 0;
      for (let j = 0; j < half; j++) {
        const even = start + j, odd = even + half;
        const tr = wr * re[odd] - wi * im[odd];
        const ti = wr * im[odd] + wi * re[odd];
        re[odd] = re[even] - tr;
        im[odd] = im[even] - ti;
        re[even] += tr;
        im[even] += ti;
        const nextWr = wr * wrStep - wi * wiStep;
        wi = wr * wiStep + wi * wrStep;
        wr = nextWr;
      }
    }
  }
}

function buildOnsetEnvelope(samples) {
  if (samples.length < FFT_SIZE) return { envelope: new Float32Array(0), rate: 0 };
  const window = new Float32Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i++) {
    window[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (FFT_SIZE - 1));
  }
  const previous = new Float32Array(FFT_SIZE / 2);
  const re = new Float32Array(FFT_SIZE);
  const im = new Float32Array(FFT_SIZE);
  const frameCount = 1 + Math.floor((samples.length - FFT_SIZE) / HOP_SIZE);
  const spectral = new Float32Array(frameCount);
  const energyFlux = new Float32Array(frameCount);
  let previousRms = 0;

  for (let frame = 0; frame < frameCount; frame++) {
    const offset = frame * HOP_SIZE;
    let energy = 0;
    for (let i = 0; i < FFT_SIZE; i++) {
      const value = samples[offset + i] * window[i];
      re[i] = value;
      im[i] = 0;
      energy += value * value;
    }
    fft(re, im);
    let flux = 0;
    let magnitudeSum = 0;
    for (let bin = 1; bin < FFT_SIZE / 2; bin++) {
      const magnitude = Math.hypot(re[bin], im[bin]);
      // Mild spectral whitening prevents bass-heavy tracks dominating every frame.
      const whitened = magnitude / (0.0001 + Math.sqrt(magnitudeSum / Math.max(1, bin - 1)));
      const positiveDifference = Math.max(0, whitened - previous[bin]);
      flux += positiveDifference;
      previous[bin] = whitened;
      magnitudeSum += magnitude;
    }
    const rms = Math.sqrt(energy / FFT_SIZE);
    spectral[frame] = flux;
    energyFlux[frame] = Math.max(0, rms - previousRms);
    previousRms = rms;
  }

  let maxSpectral = 1e-9, maxEnergy = 1e-9;
  for (let i = 0; i < frameCount; i++) {
    if (spectral[i] > maxSpectral) maxSpectral = spectral[i];
    if (energyFlux[i] > maxEnergy) maxEnergy = energyFlux[i];
  }
  const envelope = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    // Spectral flux is the primary onset feature; RMS flux adds kick/body emphasis.
    envelope[i] = 0.8 * spectral[i] / maxSpectral + 0.2 * energyFlux[i] / maxEnergy;
  }
  return { envelope, rate: ANALYSIS_RATE / HOP_SIZE };
}

function pickOnsets(envelope, rate) {
  const peaks = [];
  const radius = Math.max(3, Math.round(rate * 0.12));
  const refractory = Math.max(1, Math.round(rate * 0.09));
  for (let i = radius; i < envelope.length - radius; i++) {
    const value = envelope[i];
    if (value <= 0.08) continue;
    let mean = 0, count = 0, isPeak = true;
    for (let j = i - radius; j <= i + radius; j += 2) {
      if (j === i) continue;
      mean += envelope[j];
      count++;
      if (j < i && envelope[j] > value) { isPeak = false; break; }
      if (j > i && envelope[j] >= value) { isPeak = false; break; }
    }
    if (!isPeak || value < (mean / Math.max(1, count)) * 1.35) continue;
    if (peaks.length && i - peaks[peaks.length - 1].frame < refractory) {
      if (value > peaks[peaks.length - 1].strength) peaks[peaks.length - 1] = { frame: i, strength: value };
    } else {
      peaks.push({ frame: i, strength: value });
    }
  }
  return peaks;
}

function normalizedCorrelation(envelope, lag) {
  let dot = 0, left = 0, right = 0;
  for (let i = 0; i + lag < envelope.length; i++) {
    const a = envelope[i], b = envelope[i + lag];
    dot += a * b;
    left += a * a;
    right += b * b;
  }
  return dot / (Math.sqrt(left * right) + 1e-12);
}

export function analyzeTempo(mono, sampleRate, options = {}) {
  const empty = { bpm: null, confidence: 0, beatOffset: 0, beatTimes: [], beatMap: [], transientTimes: [], candidates: [] };
  if (!mono || mono.length < 2048 || !Number.isFinite(sampleRate) || sampleRate <= 0) return empty;

  const samples = resampleLinear(mono, sampleRate, ANALYSIS_RATE);
  const { envelope, rate } = buildOnsetEnvelope(samples);
  if (envelope.length < 8) return empty;
  let onsetPeak = 0;
  for (let i = 0; i < envelope.length; i++) if (envelope[i] > onsetPeak) onsetPeak = envelope[i];
  if (onsetPeak <= 1e-8) return empty;
  for (let i = 0; i < envelope.length; i++) envelope[i] /= onsetPeak;

  const minBpm = Math.max(40, Math.min(200, Number(options.minBpm) || 55));
  const maxBpm = Math.max(minBpm + 10, Math.min(260, Number(options.maxBpm) || 220));
  const minLag = Math.max(2, Math.floor(rate * 60 / maxBpm));
  const maxLag = Math.min(Math.floor(rate * 60 / minBpm), Math.floor(envelope.length / 2));
  if (maxLag <= minLag) return empty;

  const correlations = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) correlations[lag] = normalizedCorrelation(envelope, lag);

  const candidatesRaw = [];
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (correlations[lag] < correlations[lag - 1] || correlations[lag] < correlations[lag + 1]) continue;
    const bpm = rate * 60 / lag;
    // Harmonic summation rewards a periodic pulse even when every second/fourth beat is stronger.
    const harmonicScore = correlations[lag]
      + 0.5 * (correlations[lag * 2] || 0)
      + 0.25 * (correlations[lag * 3] || 0)
      + 0.125 * (correlations[lag * 4] || 0);
    const fullTempoPrior = options.preferFullTempo === false ? 1 : (bpm >= 85 && bpm <= 190 ? 1.12 : 1);
    candidatesRaw.push({ lag, bpm, score: harmonicScore * fullTempoPrior, rawScore: correlations[lag] });
  }
  // A narrow BPM window may contain no strict local maximum; retain its best lag.
  if (!candidatesRaw.length) {
    for (let lag = minLag; lag <= maxLag; lag++) {
      const bpm = rate * 60 / lag;
      const harmonicScore = correlations[lag]
        + 0.5 * (correlations[lag * 2] || 0)
        + 0.25 * (correlations[lag * 3] || 0)
        + 0.125 * (correlations[lag * 4] || 0);
      const fullTempoPrior = options.preferFullTempo === false ? 1 : (bpm >= 85 && bpm <= 190 ? 1.12 : 1);
      candidatesRaw.push({ lag, bpm, score: harmonicScore * fullTempoPrior, rawScore: correlations[lag] });
    }
  }
  if (!candidatesRaw.length) return empty;
  candidatesRaw.sort((a, b) => b.score - a.score);

  const candidates = [];
  for (const candidate of candidatesRaw) {
    if (candidates.every((item) => Math.abs(item.bpm - candidate.bpm) > 3)) {
      candidates.push({ bpm: Math.round(candidate.bpm * 10) / 10, score: Math.round(candidate.score * 1000) / 1000 });
      if (candidates.length >= 5) break;
    }
  }
  const best = candidatesRaw[0];
  if (!best || best.rawScore <= 0) return { ...empty, candidates };

  const left = correlations[best.lag - 1] || 0;
  const center = correlations[best.lag] || 0;
  const right = correlations[best.lag + 1] || 0;
  const curvature = left - 2 * center + right;
  const interpolation = curvature < -1e-9 ? Math.max(-0.5, Math.min(0.5, 0.5 * (left - right) / curvature)) : 0;
  const refinedLag = best.lag + interpolation;
  const phaseScores = new Float64Array(best.lag);
  for (let phase = 0; phase < best.lag; phase++) {
    for (let i = phase; i < envelope.length; i += best.lag) phaseScores[phase] += envelope[i];
  }
  let bestPhase = 0;
  for (let i = 1; i < phaseScores.length; i++) if (phaseScores[i] > phaseScores[bestPhase]) bestPhase = i;
  const beatOffset = bestPhase / rate;
  const duration = mono.length / sampleRate;
  const beatPeriod = refinedLag / rate;
  const beatTimes = [];
  for (let time = beatOffset; time < duration && beatTimes.length < 10000; time += beatPeriod) {
    beatTimes.push(Math.round(time * 1000) / 1000);
  }

  const onsetPeaks = pickOnsets(envelope, rate);
  const transientTimes = onsetPeaks.map((peak) => Math.round(peak.frame / rate * 1000) / 1000);
  const runnerUp = candidatesRaw.find((item) => Math.abs(item.lag - best.lag) > 2);
  const margin = runnerUp ? Math.max(0, best.score - runnerUp.score) : best.score;
  const confidence = Math.round(Math.max(0, Math.min(100, best.rawScore * 65 + margin * 35)));

  return {
    bpm: Math.round((rate * 60 / refinedLag) * 10) / 10,
    confidence,
    beatOffset: Math.round(beatOffset * 1000) / 1000,
    beatTimes,
    // Beat map currently mirrors the detected fixed grid; adaptive tempo correction is a later stage.
    beatMap: beatTimes,
    transientTimes,
    candidates,
  };
}

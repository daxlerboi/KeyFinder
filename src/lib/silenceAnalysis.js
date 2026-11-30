/**
 * Mixxx-inspired silence boundary analysis.
 * Uses a -60 dBFS sample threshold (0.001 amplitude) without copying Mixxx source.
 */
export function detectSilenceBounds(mono, sampleRate, threshold = 0.001) {
  const duration = mono && Number.isFinite(sampleRate) && sampleRate > 0 ? mono.length / sampleRate : 0;
  if (!mono || mono.length === 0 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return { hasAudio: false, start: 0, end: 0, leading: duration, trailing: duration, threshold };
  }
  const blockSize = Math.max(1, Math.round(sampleRate * 0.01));
  let firstAudible = -1;
  let lastAudible = -1;
  for (let start = 0; start < mono.length; start += blockSize) {
    const end = Math.min(mono.length, start + blockSize);
    let audible = false;
    for (let i = start; i < end; i++) {
      if (Math.abs(mono[i]) >= threshold) {
        audible = true;
        break;
      }
    }
    if (audible) {
      if (firstAudible < 0) firstAudible = start;
      lastAudible = end;
    }
  }
  if (firstAudible < 0) {
    return { hasAudio: false, start: 0, end: 0, leading: duration, trailing: duration, threshold };
  }
  const start = firstAudible / sampleRate;
  const end = Math.min(duration, lastAudible / sampleRate);
  return {
    hasAudio: true,
    start,
    end,
    leading: start,
    trailing: Math.max(0, duration - end),
    threshold,
  };
}

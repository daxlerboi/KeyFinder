import test from "node:test";
import assert from "node:assert/strict";
import { analyzeTempo } from "../src/lib/tempoAnalysis.js";

function makePulseTrack(bpm, durationSeconds = 24, sampleRate = 11025) {
  const samples = new Float32Array(Math.floor(durationSeconds * sampleRate));
  const interval = sampleRate * 60 / bpm;
  const beatCount = Math.ceil(durationSeconds * bpm / 60);
  for (let beat = 0; beat < beatCount; beat++) {
    const start = Math.round(beat * interval);
    for (let i = 0; i < 120 && start + i < samples.length; i++) {
      samples[start + i] = Math.exp(-i / 24);
    }
  }
  return samples;
}

test("estimates a synthetic 120 BPM pulse train and returns a beat grid", () => {
  const result = analyzeTempo(makePulseTrack(120), 11025);
  assert.ok(result.bpm !== null);
  assert.ok(Math.abs(result.bpm - 120) <= 6, `expected near 120 BPM, got ${result.bpm}`);
  assert.ok(result.confidence >= 0 && result.confidence <= 100);
  assert.ok(result.beatTimes.length > 20);
  assert.ok(result.beatTimes.every((time, index, all) => index === 0 || time > all[index - 1]));
  assert.ok(result.beatOffset >= 0 && result.beatOffset < 1);
});

test("returns no tempo for silence", () => {
  const result = analyzeTempo(new Float32Array(11025 * 5), 11025);
  assert.equal(result.bpm, null);
  assert.equal(result.beatTimes.length, 0);
});

test("handles clips that are too short for reliable tempo analysis", () => {
  const result = analyzeTempo(new Float32Array(1024), 11025);
  assert.equal(result.bpm, null);
  assert.equal(result.confidence, 0);
});

test("prefers full-time dance tempos while retaining half-time alternatives", () => {
  const result = analyzeTempo(makePulseTrack(128), 11025);
  assert.ok(Math.abs(result.bpm - 128) <= 6, `expected near 128 BPM, got ${result.bpm}`);
  const house = analyzeTempo(makePulseTrack(150), 11025);
  assert.ok(Math.abs(house.bpm - 150) <= 6, `expected near 150 BPM, got ${house.bpm}`);
  const dnb = analyzeTempo(makePulseTrack(174), 11025);
  assert.ok(Math.abs(dnb.bpm - 174) <= 6, `expected near 174 BPM, got ${dnb.bpm}`);
  assert.ok(Array.isArray(result.candidates));
  assert.ok(result.candidates.length >= 1);
  assert.ok(result.candidates.length <= 5);
});

test("respects the configured BPM analysis range", () => {
  const result = analyzeTempo(makePulseTrack(120), 11025, { minBpm: 115, maxBpm: 125 });
  assert.ok(result.bpm >= 115 && result.bpm <= 125, `expected BPM inside configured range, got ${result.bpm}`);
});

test("returns transient markers for a pulsed signal", () => {
  const result = analyzeTempo(makePulseTrack(120), 11025);
  assert.ok(Array.isArray(result.transientTimes));
  assert.ok(result.transientTimes.length > 5);
  assert.ok(result.transientTimes.every((time, index, all) => Number.isFinite(time) && (index === 0 || time > all[index - 1])));
});

test("returns a stable empty transient list for silence", () => {
  const result = analyzeTempo(new Float32Array(11025 * 5), 11025);
  assert.deepEqual(result.transientTimes, []);
});

test("can disable the full-tempo ranking preference", () => {
  const result = analyzeTempo(makePulseTrack(120), 11025, { minBpm: 55, maxBpm: 220, preferFullTempo: false });
  assert.ok(result.bpm >= 55 && result.bpm <= 220);
  assert.ok(Array.isArray(result.candidates));
});


test("returns ordered beat-map positions and spectral onset markers", () => {
  const result = analyzeTempo(makePulseTrack(128, 30), 11025);
  assert.ok(result.beatMap.length > 20);
  assert.deepEqual(result.beatMap, result.beatTimes);
  assert.ok(result.transientTimes.length > 5);
  assert.ok(result.transientTimes.every((time, index, all) => index === 0 || time > all[index - 1]));
});

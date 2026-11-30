import test from "node:test";
import assert from "node:assert/strict";
import { detectSilenceBounds } from "../src/lib/silenceAnalysis.js";

test("detects leading and trailing silence around audible audio", () => {
  const sampleRate = 1000;
  const audio = new Float32Array(5000);
  audio.fill(0.2, 1000, 4000);
  const result = detectSilenceBounds(audio, sampleRate);
  assert.equal(result.hasAudio, true);
  assert.equal(result.leading, 1);
  assert.equal(result.end, 4);
  assert.equal(result.trailing, 1);
});

test("treats a fully silent track as having no audible region", () => {
  const result = detectSilenceBounds(new Float32Array(2000), 1000);
  assert.equal(result.hasAudio, false);
  assert.equal(result.leading, 2);
  assert.equal(result.trailing, 2);
});

test("uses the documented -60 dBFS amplitude threshold", () => {
  const audio = new Float32Array([0.0005, 0.001, 0.002, 0]);
  const result = detectSilenceBounds(audio, 100);
  assert.equal(result.threshold, 0.001);
  assert.equal(result.hasAudio, true);
});

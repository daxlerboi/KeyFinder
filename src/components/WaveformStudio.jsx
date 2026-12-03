import { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, CirclePlay, Repeat, RotateCcw, Upload, Play, Pause } from "lucide-react";
import { analyzeAudioFile } from "@/lib/audioAnalysis";

const CUE_LABELS = ["A", "B", "C", "D"];
const storageKey = (name) => "keyfinder-cues-" + String(name || "untitled").toLowerCase();

export function WaveformStudio({ analysis, fileName }) {
  const [activeAnalysis, setActiveAnalysis] = useState(analysis || null);
  const [activeName, setActiveName] = useState(fileName || "");
  const [audioUrl, setAudioUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [offset, setOffset] = useState(0);
  const [cues, setCues] = useState([null, null, null, null]);
  const [cuesLoadedFor, setCuesLoadedFor] = useState(null);
  const [loop, setLoop] = useState(null);
  const [now, setNow] = useState(0);
  const [durationFromAudio, setDurationFromAudio] = useState(0);
  const [audioReady, setAudioReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loopBeats, setLoopBeats] = useState(16);
  const [waveformZoom, setWaveformZoom] = useState(1);
  const [bpmOverride, setBpmOverride] = useState(null);
  const audioRef = useRef(null);
  const analysisRequest = useRef(0);
  const bpm = Number(bpmOverride ?? activeAnalysis?.bpm) || 0;
  const duration = Number(activeAnalysis?.duration) || durationFromAudio || 0;

  useEffect(() => { setActiveAnalysis(analysis || null); setBpmOverride(null); }, [analysis]);
  useEffect(() => { if (!activeName && fileName) setActiveName(fileName); }, [fileName, activeName]);
  useEffect(() => {
    if (!Number.isFinite(analysis?.beatOffset)) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(activeName)) || "null");
      if (!Number.isFinite(saved?.offset)) setOffset(analysis.beatOffset);
    } catch { setOffset(analysis.beatOffset); }
  }, [analysis?.beatOffset]);
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(activeName)) || "null");
      setCues(Array.isArray(saved?.cues) ? [...saved.cues, null, null, null, null].slice(0, 4) : [null, null, null, null]);
      setOffset(Number.isFinite(saved?.offset) ? saved.offset : (Number.isFinite(analysis?.beatOffset) ? analysis.beatOffset : 0));
    } catch { setCues([null, null, null, null]); setOffset(0); }
    setLoop(null);
    setCuesLoadedFor(activeName);
  }, [activeName]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) { setAudioReady(false); setPlaying(false); return; }
    const update = () => { setNow(audio.currentTime || 0); setPlaying(!audio.paused); };
    const onMeta = () => { setAudioReady(true); setDurationFromAudio(audio.duration || 0); update(); };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => setPlaying(false);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("timeupdate", update);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    if (audio.readyState >= 1) onMeta();
    return () => {
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("timeupdate", update);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
    };
  }, [audioUrl]);

  useEffect(() => {
    if (cuesLoadedFor !== activeName) return;
    try { localStorage.setItem(storageKey(activeName), JSON.stringify({ cues, offset })); } catch { /* storage is optional */ }
  }, [cues, offset, activeName, cuesLoadedFor]);

  const beatSeconds = bpm > 0 ? 60 / bpm : 0;
  const grid = useMemo(() => {
    if (!beatSeconds || !duration) return [];
    const detected = !bpmOverride && Array.isArray(activeAnalysis?.beatTimes) ? activeAnalysis.beatTimes : null;
    if (detected?.length) {
      const correction = offset - (Number(activeAnalysis?.beatOffset) || 0);
      return detected.map((time) => time + correction).filter((time) => time >= 0 && time <= duration);
    }
    const count = Math.min(1000, Math.ceil((duration - Math.max(0, offset)) / beatSeconds));
    return Array.from({ length: Math.max(0, count) }, (_, i) => Math.max(0, offset) + i * beatSeconds);
  }, [beatSeconds, duration, offset, activeAnalysis?.beatTimes, activeAnalysis?.beatOffset, bpmOverride]);

  function seek(time) {
    const audio = audioRef.current;
    if (!audio || !audioReady || !Number.isFinite(time)) return;
    audio.currentTime = Math.max(0, Math.min(duration || audio.duration || 0, time));
    setNow(audio.currentTime);
  }
  function setCue(index) {
    if (!audioReady) return;
    setCues((old) => old.map((value, i) => i === index ? now : value));
  }
  function togglePlay() {
    const audio = audioRef.current;
    if (!audio || !audioReady) return;
    if (audio.paused) audio.play().catch((err) => setError(err.message || "Playback could not start."));
    else audio.pause();
  }
  async function toggleLoop() {
    const audio = audioRef.current;
    if (!audio || !audioReady || !beatSeconds) return;
    if (loop) { setLoop(null); return; }
    const start = now;
    const end = Math.min(duration || audio.duration, start + beatSeconds * loopBeats);
    if (end <= start) return;
    setLoop({ start, end });
    if (audio.paused) {
      try { await audio.play(); }
      catch (playError) { setLoop(null); setError(playError.message || "Playback could not start."); }
    }
  }

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !loop) return;
    const enforceLoop = () => {
      if (audio.currentTime >= loop.end) {
        audio.currentTime = loop.start;
        if (audio.paused) audio.play().catch(() => {});
      }
    };
    audio.addEventListener("timeupdate", enforceLoop);
    return () => audio.removeEventListener("timeupdate", enforceLoop);
  }, [loop, audioUrl]);

  async function handleFile(selected) {
    if (!selected) return;
    const requestId = ++analysisRequest.current;
    if (selected.size > 200 * 1024 * 1024) {
      setError("This file is larger than the 200 MB browser-analysis limit. Try a shorter or smaller audio file.");
      setLoading(false);
      return;
    }
    let hadSavedOffset = false;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(selected.name)) || "null");
      hadSavedOffset = Number.isFinite(saved?.offset);
    } catch { hadSavedOffset = false; }
    const nextUrl = URL.createObjectURL(selected);
    setAudioUrl(nextUrl);
    setActiveName(selected.name);
    setActiveAnalysis(null);
    setBpmOverride(null);
    setAudioReady(false);
    setDurationFromAudio(0);
    setNow(0);
    setLoop(null);
    setError("");
    setLoading(true);
    try {
      const result = await analyzeAudioFile(selected);
      if (requestId !== analysisRequest.current) return;
      setActiveAnalysis(result);
      if (!hadSavedOffset && Number.isFinite(result.beatOffset)) setOffset(result.beatOffset);
    } catch (err) {
      if (requestId === analysisRequest.current) setError(err.message || "Could not analyze this audio file.");
    } finally {
      if (requestId === analysisRequest.current) setLoading(false);
    }
  }

  const fmt = (seconds) => {
    const value = Math.max(0, Number(seconds) || 0);
    return Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0") + "." + String(Math.floor((value % 1) * 10));
  };
  const gridPosition = duration ? Math.min(100, (now / duration) * 100) : 0;

  return <div className="space-y-6">
    <section className="rounded-2xl border border-border/80 bg-card/70 p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Beat analysis workspace</p><h2 className="mt-1 font-display text-xl font-semibold">Beat grid & downbeat guide</h2><p className="mt-1 text-sm text-muted-foreground">Load the audio directly in this workspace. The BPM grid, cues and loops are then tied to this player.</p></div>
        <div className="rounded-lg border border-border bg-background px-3 py-2 text-right">
          <p className="font-mono text-sm">{bpm ? bpm + " BPM" : loading ? "Analyzing…" : "BPM unavailable"}</p>
          {bpm > 0 && <p className="mt-0.5 text-[10px] text-muted-foreground">{Number(activeAnalysis?.beatConfidence) > 0 ? "Tempo confidence " + activeAnalysis.beatConfidence + "%" : "Estimated tempo"}</p>}
        </div>
      </div>
      {Array.isArray(activeAnalysis?.bpmCandidates) && activeAnalysis.bpmCandidates.length > 1 && <div className="mt-3 space-y-2"><p className="text-[11px] text-muted-foreground">Tempo interpretations · choose the one that matches the groove</p><div className="flex flex-wrap gap-2">{activeAnalysis.bpmCandidates.slice(0, 4).map((candidate) => <button type="button" key={candidate.bpm} onClick={() => setBpmOverride(candidate.bpm)} aria-pressed={bpm === candidate.bpm} className={"rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors " + (bpm === candidate.bpm ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/40")}>{candidate.bpm} BPM</button>)}{bpmOverride !== null && <button type="button" onClick={() => setBpmOverride(null)} className="rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground">Auto</button>}</div></div>}
      {Array.isArray(activeAnalysis?.transientTimes) && activeAnalysis.transientTimes.length > 0 && <div className="mt-3 rounded-lg border border-border bg-background/60 p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="text-[11px] font-semibold text-muted-foreground">Detected transient markers</p><span className="text-[10px] text-muted-foreground">{activeAnalysis.transientTimes.length} markers · tap to audition</span></div><div className="flex flex-wrap gap-1.5">{activeAnalysis.transientTimes.slice(0, 24).map((time, index) => <button type="button" key={time + "-" + index} onClick={() => seek(time)} className="rounded-md border border-border px-2 py-1 font-mono text-[10px] text-muted-foreground hover:border-primary/50 hover:text-primary">{fmt(time)}</button>)}</div></div>}
      <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium hover:border-primary/50"><Upload className="h-4 w-4 text-primary"/> {loading ? "Analyzing track…" : "Load track for Waveform Studio"}<input type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac,.webm" className="hidden" disabled={loading} onChange={(event) => { handleFile(event.target.files?.[0]); event.target.value = ""; }}/></label>
      {activeName && <p className="mt-2 truncate text-xs text-muted-foreground">Track: {activeName}</p>}
      {error && <p role="alert" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{error}</p>}
      {audioUrl ? <div className="mt-4 space-y-3"><audio key={audioUrl} ref={audioRef} src={audioUrl} controls preload="metadata" className="w-full"/><div className="flex items-center gap-3"><button type="button" onClick={togglePlay} disabled={!audioReady} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40">{playing ? <Pause className="h-4 w-4"/> : <Play className="h-4 w-4"/>}{playing ? "Pause" : "Play"}</button><span className="font-mono text-xs text-muted-foreground">{fmt(now)} / {fmt(duration)}</span><input aria-label="Playback position" type="range" min="0" max={Math.max(0, duration)} step="0.01" value={Math.min(now, duration || 0)} onChange={(event) => seek(Number(event.target.value))} disabled={!audioReady || !duration} className="min-w-0 flex-1 accent-primary"/></div></div> : <p className="mt-4 rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">Upload the track you want to prepare. The Analyzer's saved result does not retain the original audio file, so this workspace needs its own local copy.</p>}
      <div className="mt-5 rounded-xl border border-border bg-background/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex flex-1 justify-between text-xs text-muted-foreground"><span>00:00</span><span>{fmt(duration)}</span></div><div className="flex items-center gap-1 rounded-md border border-border bg-card p-1" aria-label="Waveform zoom">{[1,2,4].map((level) => <button key={level} type="button" onClick={() => setWaveformZoom(level)} aria-pressed={waveformZoom === level} className={"rounded px-2 py-1 text-[10px] font-mono " + (waveformZoom === level ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground")}>{level}×</button>)}</div></div>
        <div className="overflow-x-auto rounded-lg scrollbar-thin"><div className="kf-waveform-track relative h-28 overflow-hidden rounded-lg" style={{width:(waveformZoom*100)+"%",minWidth:"100%"}}>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-around gap-px px-1 opacity-90">{(activeAnalysis?.peaks || []).map((peak,i) => { const min = Number(peak?.min) || 0; const max = Number(peak?.max) || 0; return <span key={i} className="kf-waveform-bar" style={{height:Math.max(2,Math.min(100,(max-min)*50))+"%"}}/>; })}</div>
          {grid.map((time, i) => <button type="button" key={i} onClick={() => seek(time)} disabled={!audioReady} className={"absolute bottom-0 top-0 z-[2] w-px p-0 " + (i % 4 === 0 ? "bg-primary/90" : "bg-foreground/20")} style={{ left: (time / duration) * 100 + "%" }} title={(i % 4 === 0 ? "Bar " + (Math.floor(i / 4) + 1) : "Beat " + (i + 1)) + " · " + fmt(time)} />)}
          {cues.map((cue,i) => cue != null && duration > 0 && <button key={"cue-marker-"+i} type="button" onClick={() => seek(cue)} className="absolute top-0 z-[4] h-full w-0.5 bg-amber-400 p-0" style={{left:(cue/duration)*100+"%"}} title={"Cue "+CUE_LABELS[i]+" · "+fmt(cue)} />)}
          <div className="pointer-events-none absolute bottom-0 top-0 z-[5] w-0.5 bg-accent shadow-[0_0_8px_hsl(var(--accent))]" style={{ left: gridPosition + "%" }} />
        </div>
        </div><div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted-foreground"><span><i className="mr-1 inline-block h-2 w-2 bg-primary"/> Bar start</span><span><i className="mr-1 inline-block h-2 w-2 bg-muted-foreground/50"/> Beat</span><span><i className="mr-1 inline-block h-2 w-2 bg-accent"/> Playhead</span></div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-xs text-muted-foreground">First beat offset: {offset.toFixed(2)}s<input type="range" min="0" max={Math.max(0, Math.min(5, duration || 5))} step="0.01" value={Math.min(offset, Math.max(0, Math.min(5, duration || 5)))} onChange={(e) => setOffset(Number(e.target.value))} className="mt-2 w-full accent-primary" /></label>
        <div className="flex flex-wrap items-end gap-2"><button type="button" onClick={() => setOffset(now)} disabled={!audioReady} className="rounded-lg border border-border px-3 py-2 text-xs hover:border-primary/50 disabled:opacity-40">Set offset to playhead</button><button type="button" onClick={() => setOffset(Math.max(0,offset-.01))} className="rounded-lg border border-border px-3 py-2 text-xs hover:border-primary/50">−10 ms</button><button type="button" onClick={() => setOffset(Math.min(Math.max(0, duration),offset+.01))} className="rounded-lg border border-border px-3 py-2 text-xs hover:border-primary/50">+10 ms</button><button type="button" onClick={() => setOffset(0)} className="rounded-lg border border-border px-3 py-2 text-xs hover:border-primary/50">Reset</button></div>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-muted-foreground">Grid is a BPM-based estimate, not a transient or verified downbeat detector. Variable-tempo tracks may drift; adjust the offset manually and verify by listening.</p>
    </section>

    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-border/80 bg-card/70 p-5">
        <div className="flex items-center gap-2"><Bookmark className="h-4 w-4 text-primary"/><h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Hot cues</h3></div>
        <p className="mt-2 text-sm text-muted-foreground">Save four quick-jump points for this track. Cues are stored locally by filename.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">{CUE_LABELS.map((label, i) => <div key={label} className="rounded-xl border border-border bg-background/60 p-3"><div className="flex items-center justify-between"><span className="font-display text-lg font-bold">{label}</span><span className="font-mono text-xs text-primary">{cues[i] == null ? "—" : fmt(cues[i])}</span></div><div className="mt-3 flex gap-2"><button type="button" onClick={() => setCue(i)} disabled={!audioReady} className="flex-1 rounded-md bg-primary px-2 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40">Set cue</button><button type="button" onClick={() => seek(cues[i])} disabled={!audioReady || cues[i] == null} className="rounded-md border border-border px-3 py-2 text-xs disabled:opacity-40"><CirclePlay className="h-4 w-4"/></button></div></div>)}</div>
        <button type="button" onClick={() => setCues([null, null, null, null])} className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"><RotateCcw className="h-3.5 w-3.5"/> Clear cues</button>
      </section>
      <section className="rounded-2xl border border-border/80 bg-card/70 p-5">
        <div className="flex items-center gap-2"><Repeat className="h-4 w-4 text-primary"/><h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Beat loops</h3></div>
        <p className="mt-2 text-sm text-muted-foreground">Create a playback loop from the current playhead using the detected tempo.</p>
        <label className="mt-4 block text-xs text-muted-foreground">Loop length<select value={loopBeats} onChange={(e) => setLoopBeats(Number(e.target.value))} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground">{[4,8,16,32].map((n) => <option key={n} value={n}>{n} beats · {(beatSeconds*n).toFixed(2)}s</option>)}</select></label>
        <button type="button" onClick={toggleLoop} disabled={!audioReady || !beatSeconds} className={"mt-4 w-full rounded-lg px-4 py-3 text-sm font-semibold " + (loop ? "border border-primary bg-primary/10 text-primary" : "bg-primary text-primary-foreground")}>{loop ? "Disable loop" : "Start " + loopBeats + "-beat loop"}</button>
        {loop && <p className="mt-3 text-xs text-muted-foreground">Loop: {fmt(loop.start)} → {fmt(loop.end)} · {loopBeats} beats</p>}
        <p className="mt-3 text-[11px] text-muted-foreground">Loop timing follows the estimated BPM; use your ears to confirm musical phrasing.</p>
      </section>
    </div>
  </div>;
}

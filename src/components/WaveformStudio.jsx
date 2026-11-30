import { useEffect, useMemo, useState } from "react";
import { AudioWaveform, Bookmark, CirclePlay, Grid3X3, Repeat, RotateCcw } from "lucide-react";

const CUE_LABELS = ["A", "B", "C", "D"];
const storageKey = (name) => "keyfinder-cues-" + String(name || "untitled").toLowerCase();

export function WaveformStudio({ analysis, fileName }) {
  const bpm = Number(analysis?.bpm) || 0;
  const duration = Number(analysis?.duration) || 0;
  const [offset, setOffset] = useState(0);
  const [cues, setCues] = useState([null, null, null, null]);
  const [loop, setLoop] = useState(null);
  const [now, setNow] = useState(0);
  const [audioReady, setAudioReady] = useState(false);
  const [loopBeats, setLoopBeats] = useState(16);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(fileName)) || "null");
      setCues(Array.isArray(saved?.cues) ? saved.cues.slice(0, 4) : [null, null, null, null]);
      setOffset(Number.isFinite(saved?.offset) ? saved.offset : 0);
    } catch { setCues([null, null, null, null]); setOffset(0); }
    setLoop(null);
  }, [fileName]);

  useEffect(() => {
    const audio = document.querySelector("audio");
    if (!audio) return;
    const update = () => { setNow(audio.currentTime || 0); setAudioReady(Boolean(audio.src && audio.readyState >= 1)); };
    const onMeta = () => { setAudioReady(true); update(); };
    audio.addEventListener("timeupdate", update);
    audio.addEventListener("loadedmetadata", onMeta);
    update();
    return () => {
      audio.removeEventListener("timeupdate", update);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.loop = false;
    };
  }, []);

  useEffect(() => {
    try { localStorage.setItem(storageKey(fileName), JSON.stringify({ cues, offset })); } catch { /* storage is optional */ }
  }, [cues, offset, fileName]);

  const beatSeconds = bpm > 0 ? 60 / bpm : 0;
  const barSeconds = beatSeconds * 4;
  const grid = useMemo(() => {
    if (!beatSeconds || !duration) return [];
    const first = Math.max(0, offset);
    const count = Math.min(500, Math.ceil((duration - first) / beatSeconds));
    return Array.from({ length: Math.max(0, count) }, (_, i) => first + i * beatSeconds);
  }, [beatSeconds, duration, offset]);

  function audioElement() { return document.querySelector("audio"); }
  function seek(time) {
    const audio = audioElement();
    if (!audio || !audioReady) return;
    audio.currentTime = Math.max(0, Math.min(duration, time));
    setNow(audio.currentTime);
  }
  function setCue(index) {
    if (!audioReady) return;
    setCues((old) => old.map((value, i) => i === index ? now : value));
  }
  function toggleLoop() {
    const audio = audioElement();
    if (!audio || !audioReady || !beatSeconds) return;
    if (loop) {
      setLoop(null);
      audio.loop = false;
      return;
    }
    const start = now;
    const end = Math.min(duration, start + beatSeconds * loopBeats);
    if (end <= start) return;
    setLoop({ start, end });
    audio.loop = false;
  }

  useEffect(() => {
    if (!loop) return;
    const audio = audioElement();
    if (!audio) return;
    const enforceLoop = () => {
      if (audio.currentTime >= loop.end) audio.currentTime = loop.start;
    };
    audio.addEventListener("timeupdate", enforceLoop);
    return () => audio.removeEventListener("timeupdate", enforceLoop);
  }, [loop]);

  const fmt = (seconds) => {
    const value = Math.max(0, Number(seconds) || 0);
    return Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0") + "." + String(Math.floor((value % 1) * 10));
  };
  const gridPosition = duration ? Math.min(100, (now / duration) * 100) : 0;

  return <div className="space-y-6">
    <section className="rounded-2xl border border-border/80 bg-card/70 p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Beat analysis workspace</p><h2 className="mt-1 font-display text-xl font-semibold">Beat grid & downbeat guide</h2><p className="mt-1 text-sm text-muted-foreground">An editable beat grid estimated from detected BPM. Set the first-beat offset by ear.</p></div>
        <span className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm">{bpm ? bpm + " BPM" : "BPM unavailable"}</span>
      </div>
      {!audioReady && <p className="mt-4 rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">Re-upload the track in Analyzer to enable cue and loop playback. The saved analysis alone does not contain the audio.</p>}
      <div className="mt-5 rounded-xl border border-border bg-background/70 p-4">
        <div className="mb-3 flex justify-between text-xs text-muted-foreground"><span>00:00</span><span>{fmt(duration)}</span></div>
        <div className="relative h-20 overflow-hidden rounded-lg bg-secondary/70">
          {grid.map((time, i) => <div key={i} className={"absolute bottom-0 top-0 w-px " + (i % 4 === 0 ? "bg-primary/80" : "bg-muted-foreground/35")} style={{ left: (time / duration) * 100 + "%" }} title={(i % 4 === 0 ? "Bar " + (Math.floor(i / 4) + 1) : "Beat " + (i + 1)) + " · " + fmt(time)} />)}
          <div className="absolute bottom-0 top-0 w-0.5 bg-accent" style={{ left: gridPosition + "%" }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted-foreground"><span><i className="mr-1 inline-block h-2 w-2 bg-primary"/> Bar start</span><span><i className="mr-1 inline-block h-2 w-2 bg-muted-foreground/50"/> Beat</span><span><i className="mr-1 inline-block h-2 w-2 bg-accent"/> Playhead</span></div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-xs text-muted-foreground">First beat offset: {offset.toFixed(2)}s<input type="range" min="0" max={Math.max(0, Math.min(5, duration || 5))} step="0.01" value={offset} onChange={(e) => setOffset(Number(e.target.value))} className="mt-2 w-full accent-primary" /></label>
        <div className="flex flex-wrap items-end gap-2"><button type="button" onClick={() => setOffset(now)} disabled={!audioReady} className="rounded-lg border border-border px-3 py-2 text-xs hover:border-primary/50 disabled:opacity-40">Set offset to playhead</button><button type="button" onClick={() => setOffset(0)} className="rounded-lg border border-border px-3 py-2 text-xs hover:border-primary/50">Reset offset</button></div>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-muted-foreground">Grid is a BPM-based estimate, not an audio-transient or verified downbeat detector. Variable-tempo tracks may drift; adjust the offset manually and verify by listening.</p>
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

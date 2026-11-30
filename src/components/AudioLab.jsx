import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, AudioWaveform, Gauge, Upload, Waves } from "lucide-react";
import { analyzeAudioFile } from "@/lib/audioAnalysis";
import { SpectrumAnalyzer } from "@/components/SpectrumAnalyzer";

function Metric({ label, value, detail, icon: Icon }) {
  return <div className="rounded-xl border border-border bg-background/60 p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="h-3.5 w-3.5 text-primary"/>{label}</div><p className="mt-2 font-display text-2xl font-semibold">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">{detail}</p></div>;
}

function liveSpectrumFrom(analyser, sampleRate) {
  const data = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(data);
  const bands = 64;
  const minHz = 30;
  const maxHz = Math.min(16000, sampleRate / 2);
  const raw = [];
  for (let i = 0; i < bands; i++) {
    const fraction = i / (bands - 1);
    const frequency = minHz * Math.pow(maxHz / minHz, fraction);
    const bin = Math.max(1, Math.min(data.length - 1, Math.round(frequency * analyser.fftSize / sampleRate)));
    let total = 0;
    let count = 0;
    for (let j = Math.max(1, bin - 1); j <= Math.min(data.length - 1, bin + 1); j++) {
      total += data[j];
      count++;
    }
    raw.push({ frequency: Math.round(frequency), magnitude: count ? total / count : 0 });
  }
  const peak = Math.max(1, ...raw.map((item) => item.magnitude));
  return raw.map((item) => ({ ...item, magnitude: item.magnitude / peak }));
}

export function AudioLab({ analysis, fileName: initialFileName = "" }) {
  const [localAnalysis, setLocalAnalysis] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [selectedName, setSelectedName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [liveSpectrum, setLiveSpectrum] = useState([]);
  const audioRef = useRef(null);
  const activeAnalysis = localAnalysis || analysis;
  const displayName = selectedName || initialFileName;

  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  async function handleFile(selected) {
    if (!selected) return;
    const nextUrl = URL.createObjectURL(selected);
    setAudioUrl((old) => { if (old) URL.revokeObjectURL(old); return nextUrl; });
    setSelectedName(selected.name);
    setLocalAnalysis(null);
    setError("");
    setLoading(true);
    try {
      const result = await analyzeAudioFile(selected);
      setLocalAnalysis(result);
      setLiveSpectrum(result.spectrum || []);
    } catch (err) {
      setError(err.message || "Could not analyze this audio file.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      setError("Live spectrum is not supported by this browser. The averaged spectrum remains available.");
      return;
    }
    let context;
    let source;
    let analyser;
    let frame = 0;
    let lastPaint = 0;
    let disposed = false;
    const start = async () => {
      try {
        if (!context) {
          context = new AC();
          analyser = context.createAnalyser();
          analyser.fftSize = 4096;
          analyser.smoothingTimeConstant = 0.82;
          source = context.createMediaElementSource(audio);
          source.connect(analyser);
          analyser.connect(context.destination);
        }
        if (context.state === "suspended") await context.resume();
        const draw = (timestamp) => {
          if (disposed || audio.paused) return;
          if (timestamp - lastPaint > 45) {
            setLiveSpectrum(liveSpectrumFrom(analyser, context.sampleRate));
            lastPaint = timestamp;
          }
          frame = window.requestAnimationFrame(draw);
        };
        if (!frame) frame = window.requestAnimationFrame(draw);
      } catch (err) {
        setError("Could not start the live spectrum: " + (err.message || "audio engine unavailable"));
      }
    };
    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      if (activeAnalysis?.spectrum) setLiveSpectrum(activeAnalysis.spectrum);
    };
    audio.addEventListener("play", start);
    audio.addEventListener("pause", stop);
    audio.addEventListener("ended", stop);
    return () => {
      disposed = true;
      audio.removeEventListener("play", start);
      audio.removeEventListener("pause", stop);
      audio.removeEventListener("ended", stop);
      if (frame) window.cancelAnimationFrame(frame);
      try { source?.disconnect(); analyser?.disconnect(); } catch { /* already disconnected */ }
      if (context && context.state !== "closed") context.close();
    };
  }, [audioUrl, activeAnalysis]);

  const metrics = useMemo(() => {
    const bins = activeAnalysis?.spectrum || [];
    const mean = (rows) => rows.length ? rows.reduce((sum, row) => sum + row.magnitude, 0) / rows.length : 0;
    const low = mean(bins.filter((row) => row.frequency < 150));
    const mid = mean(bins.filter((row) => row.frequency >= 150 && row.frequency < 2500));
    const high = mean(bins.filter((row) => row.frequency >= 2500));
    const total = bins.reduce((sum, row) => sum + row.magnitude, 0);
    const centroid = total ? bins.reduce((sum, row) => sum + row.frequency * row.magnitude, 0) / total : 0;
    return { low, mid, high, centroid };
  }, [activeAnalysis]);
  const levels = activeAnalysis?.levels || {};
  const db = (value) => Number.isFinite(value) ? value.toFixed(1) + " dBFS" : "—";
  const spectrum = liveSpectrum.length ? liveSpectrum : (activeAnalysis?.spectrum || []);

  return <div className="space-y-6">
    <section className="rounded-2xl border border-border/80 bg-card/70 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Producer diagnostics</p>
      <h2 className="mt-1 font-display text-xl font-semibold">Audio Lab</h2>
      <p className="mt-1 text-sm text-muted-foreground">Upload a track here or reuse the last Analyzer result. Play it to see the spectrum move in real time.</p>
      <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium hover:border-primary/50">
        <Upload className="h-4 w-4 text-primary"/> {loading ? "Analyzing…" : "Load audio for Audio Lab"}
        <input type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac,.webm" className="hidden" disabled={loading} onChange={(event) => { handleFile(event.target.files?.[0]); event.target.value = ""; }}/>
      </label>
      {displayName && <p className="mt-2 truncate text-xs text-muted-foreground">Track: {displayName}</p>}
      {error && <p role="alert" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{error}</p>}
      {loading && <p className="mt-2 text-xs text-primary">Analyzing key, BPM and frequency profile…</p>}
      {audioUrl && <audio key={audioUrl} ref={audioRef} src={audioUrl} controls preload="metadata" className="mt-4 w-full"/>}
      {!activeAnalysis && !loading && <p className="mt-4 text-sm text-muted-foreground">Choose an audio file to populate the measurements and spectrum.</p>}
    </section>
    {activeAnalysis && <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Sample peak" value={db(levels.peakDbfs)} detail="Highest sample level · not true peak" icon={Gauge}/>
        <Metric label="RMS level" value={db(levels.rmsDbfs)} detail="Whole-file sample RMS · not LUFS" icon={Activity}/>
        <Metric label="Crest factor" value={Number.isFinite(levels.crestFactorDb) ? levels.crestFactorDb.toFixed(1) + " dB" : "—"} detail="Peak-to-RMS difference" icon={Waves}/>
        <Metric label="Spectral centroid" value={metrics.centroid ? Math.round(metrics.centroid).toLocaleString() + " Hz" : "—"} detail="Magnitude-weighted brightness estimate" icon={AudioWaveform}/>
      </div>
      <div className="rounded-2xl border border-border/80 bg-card/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Frequency spectrum</h3><span className="text-[10px] text-muted-foreground">{audioUrl ? "Live FFT · play audio to animate" : "Averaged track snapshot"}</span></div>
        <div className="mt-4"><SpectrumAnalyzer spectrum={spectrum} levels={activeAnalysis.levels}/></div>
        <p className="mt-3 text-[11px] leading-5 text-muted-foreground">Live spectrum is a relative frequency display, not calibrated SPL. The static profile is averaged from sampled frames.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">{[{label:"Low band",value:metrics.low,range:"Below 150 Hz"},{label:"Mid band",value:metrics.mid,range:"150 Hz – 2.5 kHz"},{label:"High band",value:metrics.high,range:"Above 2.5 kHz"}].map((band) => <div key={band.label} className="rounded-xl border border-border bg-card/60 p-4"><p className="text-xs text-muted-foreground">{band.label}</p><p className="mt-2 font-mono text-xl font-semibold">{(band.value * 100).toFixed(1)}%</p><p className="mt-1 text-[11px] text-muted-foreground">{band.range} · relative average magnitude index</p></div>)}</div>
    </>}
  </div>;
}

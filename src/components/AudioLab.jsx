import { useMemo } from "react";
import { Activity, AudioWaveform, Gauge, Waves } from "lucide-react";
import { SpectrumAnalyzer } from "@/components/SpectrumAnalyzer";

function Metric({ label, value, detail, icon: Icon }) {
  return <div className="rounded-xl border border-border bg-background/60 p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="h-3.5 w-3.5 text-primary"/>{label}</div><p className="mt-2 font-display text-2xl font-semibold">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">{detail}</p></div>;
}

export function AudioLab({ analysis }) {
  const metrics = useMemo(() => {
    const bins = analysis?.spectrum || [];
    const mean = (rows) => rows.length ? rows.reduce((sum, row) => sum + row.magnitude, 0) / rows.length : 0;
    const low = mean(bins.filter((row) => row.frequency < 150));
    const mid = mean(bins.filter((row) => row.frequency >= 150 && row.frequency < 2500));
    const high = mean(bins.filter((row) => row.frequency >= 2500));
    const total = bins.reduce((sum, row) => sum + row.magnitude, 0);
    const centroid = total ? bins.reduce((sum, row) => sum + row.frequency * row.magnitude, 0) / total : 0;
    return { low, mid, high, centroid };
  }, [analysis]);
  if (!analysis) return <div className="rounded-xl border border-border bg-card/60 p-6"><h2 className="font-semibold">Analyze a track first</h2><p className="mt-1 text-sm text-muted-foreground">Load a track in the Analyzer to inspect its spectrum and sample-level measurements.</p></div>;
  const levels = analysis.levels || {};
  const db = (value) => Number.isFinite(value) ? value.toFixed(1) + " dBFS" : "—";
  return <div className="space-y-6">
    <section className="rounded-2xl border border-border/80 bg-card/70 p-5"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Producer diagnostics</p><h2 className="mt-1 font-display text-xl font-semibold">Audio Lab</h2><p className="mt-1 text-sm text-muted-foreground">Inspect the track's averaged frequency profile and sample-level dynamics.</p></section>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Sample peak" value={db(levels.peakDbfs)} detail="Highest sample level · not true peak" icon={Gauge}/>
      <Metric label="RMS level" value={db(levels.rmsDbfs)} detail="Whole-file sample RMS · not LUFS" icon={Activity}/>
      <Metric label="Crest factor" value={Number.isFinite(levels.crestFactorDb) ? levels.crestFactorDb.toFixed(1) + " dB" : "—"} detail="Peak-to-RMS difference" icon={Waves}/>
      <Metric label="Spectral centroid" value={metrics.centroid ? Math.round(metrics.centroid).toLocaleString() + " Hz" : "—"} detail="Magnitude-weighted brightness estimate" icon={AudioWaveform}/>
    </div>
    <div className="rounded-2xl border border-border/80 bg-card/70 p-5"><h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Frequency spectrum</h3><div className="mt-4"><SpectrumAnalyzer spectrum={analysis.spectrum} levels={analysis.levels}/></div><p className="mt-3 text-[11px] leading-5 text-muted-foreground">Spectrum values are relative, averaged snapshots from sampled frames. They are not calibrated SPL or loudness measurements.</p></div>
    <div className="grid gap-3 sm:grid-cols-3">{[{label:"Low band",value:metrics.low,range:"Below 150 Hz"},{label:"Mid band",value:metrics.mid,range:"150 Hz – 2.5 kHz"},{label:"High band",value:metrics.high,range:"Above 2.5 kHz"}].map((band) => <div key={band.label} className="rounded-xl border border-border bg-card/60 p-4"><p className="text-xs text-muted-foreground">{band.label}</p><p className="mt-2 font-mono text-xl font-semibold">{(band.value * 100).toFixed(1)}%</p><p className="mt-1 text-[11px] text-muted-foreground">{band.range} · relative average magnitude index</p></div>)}</div>
  </div>;
}

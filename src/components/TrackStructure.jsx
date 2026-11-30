import { Activity, Layers3, Music2 } from "lucide-react";
import { formatTime } from "@/lib/audioAnalysis";

export function KeyAlternatives({ candidates = [] }) {
  if (!candidates.length) return null;
  return <section className="rounded-xl border border-border/80 bg-card/60 p-4"><div className="mb-2 flex items-center gap-2"><Music2 className="h-4 w-4 text-primary"/><h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Other possible keys</h3></div><div className="flex flex-wrap gap-2">{candidates.slice(1, 5).map((item) => <span key={item.keyName} className="rounded-lg border border-border bg-background px-3 py-2 text-xs"><strong>{item.keyName}</strong><span className="ml-2 text-muted-foreground">{item.score.toFixed(2)}</span></span>)}</div><p className="mt-2 text-[10px] text-muted-foreground">Ranked profile matches, not probabilities. Relative keys and modes can be ambiguous in full mixes.</p></section>;
}

export function HpcpProfile({ profile = [], tuningCents = 0 }) {
  if (!Array.isArray(profile) || profile.length !== 36) return null;
  const labels = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  return <section className="rounded-xl border border-border/80 bg-card/60 p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2"><Activity className="h-4 w-4 text-primary"/><h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">High-resolution pitch profile</h3></div>
      <span className="rounded-md bg-secondary px-2 py-1 font-mono text-[10px] text-muted-foreground">Tuning {tuningCents > 0 ? "+" : ""}{tuningCents} cents</span>
    </div>
    <div className="flex h-24 items-end gap-[2px]" role="img" aria-label="36-bin pitch-class profile with tuning correction">
      {profile.map((value, index) => <div key={index} title={labels[Math.floor(index / 3)] + " · " + Math.round(value * 100) + "%"} className="flex h-full min-w-0 flex-1 flex-col justify-end">
        <div className={"w-full rounded-t-[2px] " + (index % 3 === 1 ? "bg-primary" : "bg-primary/45")} style={{ height: Math.max(2, value * 100) + "%" }}/>
      </div>)}
    </div>
    <div className="mt-2 grid grid-cols-12 text-center font-mono text-[9px] text-muted-foreground">{labels.map((label) => <span key={label}>{label}</span>)}</div>
    <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">36-bin, tuning-corrected pitch-class profile. It preserves finer pitch placement than the 12-bin overview; the displayed cents value is an estimate, not a calibrated instrument tuner.</p>
  </section>;
}

export function ChordTimeline({ segments = [] }) {
  if (!segments.length) return null;
  return <section className="rounded-2xl border border-border/80 bg-card/75 p-4 shadow-sm sm:p-5">
    <div className="mb-3 flex items-center gap-2"><Music2 className="h-4 w-4 text-primary"/><h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Chord progression · estimate</h3></div>
    <div className="flex gap-2 overflow-x-auto pb-2">{segments.map((item, index) => <div key={item.start + "-" + index} className="min-w-[90px] flex-1 rounded-xl border border-border bg-background/70 p-3">
      <p className="font-mono text-[10px] text-muted-foreground">{formatTime(item.start)}</p><p className="mt-2 font-display text-xl font-bold text-foreground">{item.chord}</p><p className="mt-1 text-[10px] text-muted-foreground">{item.confidence}% relative score</p>
    </div>)}</div>
    <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Chroma-template estimates from overlapping windows. Dense mixes, inversions, bass notes and layered samples can produce ambiguous labels; verify by ear.</p>
  </section>;
}

export function PhraseEnergyGuide({ phrases = [] }) {
  if (!phrases.length) return null;
  return <section className="rounded-2xl border border-border/80 bg-card/75 p-4 shadow-sm sm:p-5">
    <div className="mb-3 flex items-center gap-2"><Layers3 className="h-4 w-4 text-primary"/><h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Phrase & energy guide</h3><span className="ml-auto text-[10px] text-muted-foreground">{phrases[0].endBar - phrases[0].startBar + 1} bars / block</span></div>
    <div className="flex gap-2 overflow-x-auto pb-2">{phrases.map((item) => <div key={item.index} className="min-w-[90px] flex-1 rounded-xl border border-border bg-background/70 p-3">
      <p className="font-mono text-[10px] text-muted-foreground">Bars {item.startBar}–{item.endBar}</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{width: item.energy + "%"}}/></div><p className="mt-2 text-xs font-semibold capitalize text-foreground">{item.level} energy</p><p className="text-[10px] text-muted-foreground">{formatTime(item.start)}–{formatTime(item.end)}</p>
    </div>)}</div>
    <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Energy is measured from RMS loudness over beat-grid-aligned blocks. Bar divisions are estimated from the detected BPM; this is a DJ preparation guide, not automatic musical phrase recognition.</p>
  </section>;
}

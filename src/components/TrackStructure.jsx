import { AudioWaveform, Layers3, Music2 } from "lucide-react";
import { formatTime } from "@/lib/audioAnalysis";

export function KeyAlternatives({ candidates = [] }) {
  if (!candidates.length) return null;
  return <section className="rounded-xl border border-border/80 bg-card/60 p-4"><div className="mb-2 flex items-center gap-2"><Music2 className="h-4 w-4 text-primary"/><h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Other possible keys</h3></div><div className="flex flex-wrap gap-2">{candidates.slice(1, 5).map((item) => <span key={item.keyName} className="rounded-lg border border-border bg-background px-3 py-2 text-xs"><strong>{item.keyName}</strong><span className="ml-2 text-muted-foreground">{item.score.toFixed(2)}</span></span>)}</div><p className="mt-2 text-[10px] text-muted-foreground">Ranked profile matches, not probabilities. Relative keys and modes can be ambiguous in full mixes.</p></section>;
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

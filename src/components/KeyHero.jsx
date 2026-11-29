import { useState } from "react";
import { Music4, Gauge, Activity, Copy, Check, Sparkles } from "lucide-react";

export function KeyHero({ analysis, fileName }) {
  const { keyName, camelot, confidence, bpm } = analysis;
  const [copied, setCopied] = useState("");
  async function copyValue(label, value) {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1400);
    } catch {
      setCopied("unavailable");
    }
  }
  const copyButton = (label, value) => (
    <button type="button" onClick={() => copyValue(label, value)} title={`Copy ${label}`} aria-label={`Copy ${label}`} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {copied === label ? <Check className="h-3.5 w-3.5 text-primary"/> : <Copy className="h-3.5 w-3.5"/>}
    </button>
  );
  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-border/80 bg-card/80 p-5 shadow-xl shadow-black/5 sm:p-8">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.09] via-transparent to-accent/[0.08]"/>
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"/>
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary"><Sparkles className="h-3.5 w-3.5"/></span>
            <span className="truncate">{fileName || "Track analysis"}</span>
          </div>
          <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">Analysis complete</span>
        </div>
        <div className="mt-7 grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Detected musical key</p>
            <div className="mt-2 flex flex-wrap items-end gap-x-5 gap-y-2">
              <span className="font-display text-7xl font-bold leading-[0.9] tracking-[-0.07em] text-primary sm:text-8xl">{camelot.code}</span>
              <div className="pb-1">
                <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{keyName}</h1>
                <p className="mt-1 text-xs text-muted-foreground">{camelot.letter === "B" ? "Major" : "Minor"} · Camelot notation</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/70 px-2.5 py-1.5 text-xs font-mono">{camelot.code} {copyButton("Camelot", camelot.code)}</span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/70 px-2.5 py-1.5 text-xs">{keyName} {copyButton("key", keyName)}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border/80 bg-background/65 p-4">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"><Activity className="h-3.5 w-3.5 text-primary"/> Tempo</div>
              <div className="mt-3 flex items-baseline gap-1"><span className="font-display text-4xl font-semibold tabular-nums">{bpm || "—"}</span><span className="text-xs text-muted-foreground">BPM</span></div>
              {bpm ? <button type="button" onClick={() => copyValue("BPM", bpm)} className="mt-2 text-[11px] text-primary hover:underline">{copied === "BPM" ? "Copied" : "Copy tempo"}</button> : <p className="mt-2 text-[11px] text-muted-foreground">Not detected</p>}
            </div>
            <div className="rounded-xl border border-border/80 bg-background/65 p-4">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"><Gauge className="h-3.5 w-3.5 text-primary"/> Confidence</div>
              <div className="mt-3 flex items-baseline gap-1"><span className="font-display text-4xl font-semibold tabular-nums">{confidence}</span><span className="text-xs text-muted-foreground">%</span></div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-700" style={{width:`${confidence}%`}}/></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

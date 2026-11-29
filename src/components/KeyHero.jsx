import { Music4, Gauge, Activity } from "lucide-react";

export function KeyHero({ analysis, fileName }) {
  const { keyName, camelot, confidence, bpm } = analysis;
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-card/60 p-8 sm:p-10">
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
      <div className="relative">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {fileName ? fileName : "Detected key"}
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-4">
          <div className="flex items-baseline gap-4">
            <span className="font-display text-6xl font-bold leading-none text-primary text-glow-accent sm:text-7xl">
              {camelot.code}
            </span>
            <span className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{keyName}</span>
          </div>
          {bpm && (
            <div className="flex items-center gap-2 rounded-full border border-border bg-background px-4 py-1.5">
              <Activity className="h-4 w-4 text-primary" />
              <span className="font-mono text-sm font-semibold">{bpm}</span>
              <span className="text-xs text-muted-foreground">BPM</span>
            </div>
          )}
        </div>

        <div className="mt-6 max-w-md">
          <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
            <Gauge className="h-3.5 w-3.5" />
            <span>Key confidence</span>
            <span className="ml-auto font-mono text-foreground">{confidence}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-background">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-700"
              style={{ width: `${confidence}%` }}
            />
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Music4 className="h-3.5 w-3.5" />
            <span>
              Camelot <span className="font-mono text-foreground">{camelot.letter === "B" ? "major" : "minor"}</span> wheel
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
import { Shuffle } from "lucide-react";

export function CamelotCard({ analysis }) {
  const { camelot, compatibleKeys, codeToKey } = analysis;
  return (
    <div className="rounded-lg border border-border bg-card/60 p-5">
      <div className="mb-4 flex items-center gap-2">
        <Shuffle className="h-4 w-4 text-accent" />
        <h3 className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Harmonic mixing</h3>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Keys that mix perfectly with <span className="font-mono text-foreground">{camelot.code}</span>:
      </p>
      <div className="space-y-2">
        {compatibleKeys.map((k) => (
          <div
            key={k.code}
            className="flex items-center justify-between rounded-md border border-border bg-background/60 px-3 py-2.5"
          >
            <div className="flex items-center gap-3">
              <span className="font-display text-lg font-semibold text-primary">{k.code}</span>
              <span className="text-sm text-foreground">{codeToKey(k.code)}</span>
            </div>
            <span className="text-xs text-muted-foreground">{k.rel}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
import { NOTE_NAMES } from "@/lib/audioAnalysis";

export function ChromaVisualizer({ chroma }) {
  const data = chroma && chroma.length === 12 ? chroma : new Array(12).fill(0);
  const maxVal = Math.max(...data, 0.0001);
  // Highlight the detected tonic (tallest, dominant) bar.
  const tonicIdx = data.indexOf(maxVal);

  return (
    <div className="rounded-lg border border-border bg-card/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Pitch chroma</h3>
        <span className="text-xs text-muted-foreground">C → B</span>
      </div>
      <div className="flex h-40 items-end gap-1.5">
        {data.map((v, i) => {
          const height = Math.max(4, (v / maxVal) * 100);
          const isTonic = i === tonicIdx && chroma;
          return (
            <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1.5">
              <div className="flex w-full flex-1 items-end">
                <div
                  className={`w-full rounded-t-md transition-all duration-500 ${
                    isTonic
                      ? "bg-gradient-to-t from-primary to-accent"
                      : "bg-gradient-to-t from-primary/30 to-primary/60"
                  }`}
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className={`text-[10px] font-mono ${isTonic ? "text-primary" : "text-muted-foreground"}`}>
                {NOTE_NAMES[i]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
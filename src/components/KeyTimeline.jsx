import { Music2 } from "lucide-react";
import { formatTime } from "@/lib/audioAnalysis";

export function KeyTimeline({ segments = [] }) {
  if (!Array.isArray(segments) || !segments.length) return null;
  return (
    <section className="rounded-2xl border border-border/80 bg-card/75 p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <Music2 className="h-4 w-4 text-primary" />
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Key over time</h3>
        <span className="ml-auto text-[10px] text-muted-foreground">16s windows · 8s step</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {segments.map((segment, index) => (
          <div key={segment.start + "-" + index} className="min-w-[112px] flex-1 rounded-xl border border-border bg-background/70 p-3">
            <p className="font-mono text-[10px] text-muted-foreground">{formatTime(segment.start)}–{formatTime(segment.end)}</p>
            <p className="mt-2 font-display text-lg font-semibold text-foreground">{segment.keyName}</p>
            <p className="mt-0.5 text-xs font-semibold text-primary">{segment.camelot}</p>
            <p className="mt-2 text-[10px] text-muted-foreground">{segment.confidence}% relative confidence</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Windowed estimates can overlap and may vary with vocals, samples or section changes. Use them as a guide, not a definitive transcription.</p>
    </section>
  );
}

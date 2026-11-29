import { Clock, Waves, Boxes, FileAudio } from "lucide-react";

export function FileSpecs({ analysis }) {
  const rows = [
    { icon: Clock, label: "Duration", value: analysis.formatTime(analysis.duration) },
    { icon: Waves, label: "Sample rate", value: `${(analysis.sampleRate / 1000).toFixed(1)} kHz` },
    { icon: Boxes, label: "Channels", value: analysis.channels === 1 ? "Mono" : `${analysis.channels} ch` },
    { icon: FileAudio, label: "Format", value: analysis.format },
  ];
  return (
    <div className="rounded-lg border border-border bg-card/60 p-5">
      <h3 className="mb-4 text-xs uppercase tracking-[0.2em] text-muted-foreground">File specs</h3>
      <dl className="space-y-3">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between text-sm">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <r.icon className="h-3.5 w-3.5" />
              {r.label}
            </dt>
            <dd className="font-mono text-foreground">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
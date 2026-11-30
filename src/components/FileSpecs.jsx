import { Clock, Waves, Boxes, FileAudio } from "lucide-react";

export function FileSpecs({ analysis }) {
  const rows = [
    { icon: Clock, label: "Duration", value: analysis.formatTime(analysis.duration) },
    { icon: Waves, label: "Sample rate", value: `${(analysis.sampleRate / 1000).toFixed(1)} kHz` },
    { icon: Boxes, label: "Channels", value: analysis.channels === 1 ? "Mono" : `${analysis.channels} ch` },
    { icon: FileAudio, label: "Format", value: analysis.format },
    ...(analysis.silence ? [
      { icon: Clock, label: "Leading silence", value: `${analysis.silence.leading.toFixed(2)} s` },
      { icon: Clock, label: "Trailing silence", value: `${analysis.silence.trailing.toFixed(2)} s` },
    ] : []),
  ];
  return (
    <div className="rounded-2xl border border-border/80 bg-card/75 p-5 shadow-sm transition-all hover:border-primary/25 hover:shadow-lg hover:shadow-black/5">
      <div className="mb-4 flex items-center justify-between"><h3 className="text-sm font-semibold">Track details</h3><span className="rounded-md bg-secondary px-2 py-1 text-[10px] font-medium text-muted-foreground">Metadata</span></div>
      <dl className="space-y-3.5">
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
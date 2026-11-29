import { Activity } from "lucide-react";

function formatDb(value) {
  return Number.isFinite(value) ? `${value.toFixed(1)} dBFS` : "—";
}

export function SpectrumAnalyzer({ spectrum = [], levels }) {
  const bins = spectrum.length ? spectrum : [];
  return (
    <section className="group rounded-2xl border border-border/80 bg-card/75 p-4 shadow-sm transition-all hover:border-primary/25 hover:shadow-lg hover:shadow-black/5 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Frequency spectrum</h3>
        </div>
        <span className="text-[10px] text-muted-foreground">Log frequency · relative level</span>
      </div>
      <div className="flex h-40 items-end gap-[3px] rounded-lg border border-border/50 bg-background/40 px-2 pt-3" role="img" aria-label="Average frequency spectrum from low to high frequencies">
        {bins.map((bin, index) => (
          <div key={index} className="group relative flex h-full flex-1 items-end" title={`${bin.frequency} Hz · ${(bin.magnitude * 100).toFixed(0)}%`}>
            <div
              className="w-full rounded-t-sm bg-gradient-to-t from-primary/45 to-primary transition-all duration-200 group-hover:brightness-110"
              style={{ height: `${Math.max(2, bin.magnitude * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground">
        <span>30 Hz</span><span>100 Hz</span><span>1 kHz</span><span>10 kHz+</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
        {["Low", "Mid", "High"].map((label) => (
          <div key={label}>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className="mt-1 text-xs font-medium text-foreground">{label === "Low" ? "30–250 Hz" : label === "Mid" ? "250 Hz–4 kHz" : "4–16 kHz"}</p>
          </div>
        ))}
      </div>
      {levels && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-md bg-background/70 p-2 text-center">
            <p className="text-[10px] text-muted-foreground">Peak</p>
            <p className="mt-1 font-mono text-xs font-semibold">{formatDb(levels.peakDbfs)}</p>
          </div>
          <div className="rounded-md bg-background/70 p-2 text-center">
            <p className="text-[10px] text-muted-foreground">RMS</p>
            <p className="mt-1 font-mono text-xs font-semibold">{formatDb(levels.rmsDbfs)}</p>
          </div>
          <div className="rounded-md bg-background/70 p-2 text-center">
            <p className="text-[10px] text-muted-foreground">Crest factor</p>
            <p className="mt-1 font-mono text-xs font-semibold">{levels.crestFactorDb === null ? "—" : `${levels.crestFactorDb.toFixed(1)} dB`}</p>
          </div>
        </div>
      )}
      <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
        Spectrum is an averaged, relative snapshot of the track. Peak and RMS are sample-based dBFS measurements, not LUFS or a broadcast loudness reading.
      </p>
    </section>
  );
}

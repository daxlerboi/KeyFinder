import { useMemo, useState } from "react";
import { ArrowDownUp, GitCompareArrows, ListMusic, Sparkles } from "lucide-react";

const LIBRARY_KEY = "keyfinder-library-v1";
const parseCamelot = (code) => ({ number: Number.parseInt(code, 10), letter: String(code || "").slice(-1) });
const harmonicDistance = (a, b) => {
  if (!a || !b) return 99;
  const x = parseCamelot(a), y = parseCamelot(b);
  const delta = Math.abs(x.number - y.number);
  const adjacent = delta === 1 || delta === 11;
  if (x.number === y.number && x.letter === y.letter) return 0;
  if (x.number === y.number && x.letter !== y.letter) return 1;
  if (x.letter === y.letter && adjacent) return 1;
  return 3 + Math.min(delta, 12 - delta);
};
function readLibrary() {
  try {
    const rows = JSON.parse(localStorage.getItem(LIBRARY_KEY) || "[]");
    return Array.isArray(rows) ? rows.filter((row) => row && row.name && row.camelot) : [];
  } catch { return []; }
}
export function MixPlanner() {
  const [library] = useState(readLibrary);
  const [sourceId, setSourceId] = useState(library[0]?.id || library[0]?.name || "");
  const [maxBpm, setMaxBpm] = useState(8);
  const [allowTempoDouble, setAllowTempoDouble] = useState(true);
  const source = library.find((row) => String(row.id || row.name) === sourceId);
  const recommendations = useMemo(() => {
    if (!source) return [];
    return library.filter((row) => row !== source).map((row) => {
      const keyDistance = harmonicDistance(source.camelot, row.camelot);
      const sourceBpm = Number(source.bpm), targetBpm = Number(row.bpm);
      const direct = sourceBpm && targetBpm ? Math.abs(sourceBpm - targetBpm) : Infinity;
      const halfDouble = sourceBpm && targetBpm && allowTempoDouble
        ? Math.min(direct, Math.abs(sourceBpm * 2 - targetBpm), Math.abs(sourceBpm - targetBpm * 2))
        : direct;
      const bpmGap = Number.isFinite(halfDouble) ? halfDouble : null;
      const compatible = keyDistance <= 1 && (bpmGap == null || bpmGap <= maxBpm);
      const score = keyDistance * 20 + (bpmGap == null ? 15 : bpmGap);
      return { ...row, keyDistance, bpmGap, compatible, score };
    }).sort((a, b) => a.score - b.score);
  }, [library, source, maxBpm, allowTempoDouble]);
  return <div className="space-y-6">
    <section className="rounded-2xl border border-border/80 bg-card/70 p-5"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Set preparation</p><h2 className="mt-1 font-display text-xl font-semibold">Mix Planner</h2><p className="mt-1 text-sm text-muted-foreground">Rank saved tracks by Camelot relationship and BPM proximity. Recommendations are metadata-based starting points, not guaranteed-sounding transitions.</p></section>
    {library.length < 2 ? <div className="rounded-xl border border-dashed border-border bg-card/50 p-6"><ListMusic className="h-6 w-6 text-primary"/><h3 className="mt-3 font-semibold">Build your library first</h3><p className="mt-1 text-sm text-muted-foreground">Save at least two analyzed tracks in Library to compare possible next tracks.</p><a href="/library" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Open Library</a></div> : <>
      <section className="grid gap-4 rounded-xl border border-border bg-card/60 p-5 md:grid-cols-3">
        <label className="text-xs text-muted-foreground md:col-span-1">Starting track<select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">{library.map((row) => <option key={row.id || row.name} value={String(row.id || row.name)}>{row.name}</option>)}</select></label>
        <label className="text-xs text-muted-foreground">Maximum BPM difference: {maxBpm} BPM<input type="range" min="1" max="20" value={maxBpm} onChange={(e) => setMaxBpm(Number(e.target.value))} className="mt-3 w-full accent-primary"/></label>
        <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={allowTempoDouble} onChange={(e) => setAllowTempoDouble(e.target.checked)} className="accent-primary"/> Consider half/double-time matches</label>
      </section>
      {source && <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4"><GitCompareArrows className="h-5 w-5 text-primary"/><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">Mixing from</p><p className="truncate font-semibold">{source.name}</p></div><span className="font-mono text-sm text-primary">{source.camelot} · {source.bpm || "—"} BPM</span></div>}
      <section className="space-y-3"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary"/><h3 className="text-sm font-semibold">Suggested next tracks</h3><span className="text-xs text-muted-foreground">{recommendations.length} candidates</span></div>
        {recommendations.map((row, index) => <article key={row.id || row.name} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/60 p-4"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary font-mono text-xs">{index + 1}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{row.name}</p><p className="mt-1 text-xs text-muted-foreground">{row.key || "Key unavailable"} · {row.bpm || "BPM unavailable"} BPM</p></div><div className="flex items-center gap-3 text-right"><div><p className="font-mono text-sm text-primary">{row.camelot}</p><p className="text-[10px] text-muted-foreground">{row.keyDistance === 0 ? "Same key" : row.keyDistance === 1 ? "Harmonic neighbor" : "Less direct match"}</p></div><div><p className="font-mono text-sm">{row.bpmGap == null ? "—" : row.bpmGap.toFixed(1) + " BPM"}</p><p className="text-[10px] text-muted-foreground">Tempo gap</p></div></div></article>)}
        {!recommendations.length && <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">No other tracks are available in this library.</p>}
      </section>
      <p className="text-[11px] leading-5 text-muted-foreground">The ranking uses Camelot distance and tempo difference only. It does not listen for phrase alignment, energy, arrangement, bass clashes or actual mix quality. Refresh this page after adding tracks to your library.</p>
    </>}
  </div>;
}

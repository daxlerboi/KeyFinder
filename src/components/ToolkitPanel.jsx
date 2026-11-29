import { useMemo, useRef, useState } from "react";
import { analyzeAudioFile, NOTE_NAMES } from "@/lib/audioAnalysis";
import { AudioLines, BookmarkPlus, Download, GitCompareArrows, Library, Loader2, Music2, Plus, RotateCcw, Search, Upload } from "lucide-react";

const STORAGE_KEY = "keyfinder-library-v1";
const CAMELOT = {
  major: {0:8,7:9,2:10,9:11,4:12,11:1,6:2,1:3,8:4,3:5,10:6,5:7},
  minor: {9:8,4:9,11:10,6:11,1:12,8:1,3:2,10:3,5:4,0:5,7:6,2:7}
};
const keyFor = (tonic, mode) => {
  const map = CAMELOT[mode];
  const code = `${map[tonic]}${mode === "major" ? "B" : "A"}`;
  return { code, name: `${NOTE_NAMES[tonic]} ${mode === "major" ? "Major" : "Minor"}` };
};
const parseCode = (code) => ({ number: Number.parseInt(code, 10), letter: code.slice(-1) });
const compatible = (a, b) => {
  if (!a || !b) return false;
  const x = parseCode(a), y = parseCode(b);
  const distance = Math.abs(x.number - y.number);
  return (x.letter === y.letter && (distance === 0 || distance === 1 || distance === 11)) ||
    (x.number === y.number && x.letter !== y.letter);
};
const fmt = (n) => Number.isFinite(n) ? n.toFixed(1) : "—";

function Panel({ title, icon: Icon, children, className = "" }) {
  return <section className={`group rounded-xl border border-border/80 bg-card/70 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg hover:shadow-black/5 ${className}`}>
    <div className="mb-4 flex items-center gap-2"><Icon className="h-4 w-4 text-primary" /><h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{title}</h3></div>
    {children}
  </section>;
}

export function ToolkitPanel({ analysis, file }) {
  const [library, setLibrary] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
  });
  const [query, setQuery] = useState("");
  const [second, setSecond] = useState(null);
  const [secondStatus, setSecondStatus] = useState("idle");
  const [batch, setBatch] = useState([]);
  const [batchBusy, setBatchBusy] = useState(false);
  const [manualBpm, setManualBpm] = useState(String(analysis.bpm || ""));
  const [targetKey, setTargetKey] = useState(analysis.keyName);
  const [batchProgress, setBatchProgress] = useState("");
  const [selectedWheel, setSelectedWheel] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const inputRef = useRef(null);
  const secondRef = useRef(null);

  const wheelItems = useMemo(() => Array.from({length:24}, (_, i) => {
    const number = i < 12 ? i + 1 : i - 11;
    const letter = i < 12 ? "A" : "B";
    const current = analysis.camelot.code === `${number}${letter}`;
    const neighbors = [analysis.camelot.number, analysis.camelot.number === 12 ? 1 : analysis.camelot.number + 1, analysis.camelot.number === 1 ? 12 : analysis.camelot.number - 1];
    const compatibleSlot = letter === analysis.camelot.letter || number === analysis.camelot.number;
    return {number, letter, current, compatible: compatibleSlot && neighbors.includes(number)};
  }), [analysis]);

  function saveCurrent() {
    const entry = { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, name: file?.name || "Untitled track", key: analysis.keyName, camelot: analysis.camelot.code, bpm: analysis.bpm, duration: analysis.duration, savedAt: new Date().toISOString() };
    const next = [entry, ...library.filter(x => x.name !== entry.name)].slice(0, 200);
    setLibrary(next); localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSavedNotice(true); window.setTimeout(() => setSavedNotice(false), 1800);
  }
  function removeTrack(id) {
    const next = library.filter(x => x.id !== id); setLibrary(next); localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  function exportLibrary() {
    const blob = new Blob([JSON.stringify(library, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href=url; a.download="keyfinder-library.json"; a.click(); URL.revokeObjectURL(url);
  }
  async function analyzeSecond(selected) {
    if (!selected) return;
    setSecondStatus("loading"); setSecond(null);
    try { const result = await analyzeAudioFile(selected); setSecond({name:selected.name, result}); setSecondStatus("ready"); }
    catch (e) { setSecondStatus("error"); setSecond({name:selected.name, error:e.message}); }
  }
  async function analyzeBatch(files) {
    const selected = Array.from(files || []).filter(f => f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(f.name)).slice(0,20);
    if (!selected.length) return;
    setBatchBusy(true); setBatch([]); const rows = [];
    for (let i=0;i<selected.length;i++) {
      setBatchProgress(`Analyzing ${i+1} of ${selected.length}: ${selected[i].name}`);
      try {
        const result = await analyzeAudioFile(selected[i]);
        rows.push({name:selected[i].name, key:result.keyName, camelot:result.camelot.code, bpm:result.bpm, confidence:result.confidence, duration:result.duration});
      } catch (e) { rows.push({name:selected[i].name, error:e.message}); }
      setBatch([...rows]);
    }
    setBatchBusy(false); setBatchProgress("");
  }
  function exportBatch() {
    const blob = new Blob([JSON.stringify(batch, null, 2)], {type:"application/json"});
    const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="keyfinder-batch-analysis.json"; a.click(); URL.revokeObjectURL(url);
  }
  const filteredLibrary = library.filter(x => `${x.name} ${x.key} ${x.camelot} ${x.bpm}`.toLowerCase().includes(query.toLowerCase()));
  const bpm = Number(manualBpm);
  const target = targetKey.match(/^([A-G]#?) (Major|Minor)$/);
  const targetTonic = target ? NOTE_NAMES.indexOf(target[1]) : -1;
  const semitones = targetTonic < 0 ? null : ((targetTonic - analysis.tonic + 18) % 12) - 6;
  const pitch = semitones === null ? null : Math.pow(2, semitones / 12);

  return <div className="mt-6 space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs uppercase tracking-[0.2em] text-primary">Producer tools</p><h2 className="mt-1 font-display text-2xl font-semibold">Mix, compare & organize</h2></div>
      <button onClick={saveCurrent} className="inline-flex items-center gap-2 rounded-lg border border-primary/35 bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition-all hover:-translate-y-0.5 hover:bg-primary/15 hover:shadow-md hover:shadow-primary/10"><BookmarkPlus className="h-4 w-4"/>{savedNotice?"Saved to library":"Save to library"}</button>
    </div>

    <section id="dj-tools" className="scroll-mt-28 space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div><p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Mixing workspace</p><h2 className="mt-1 font-display text-xl font-semibold">DJ tools</h2></div>
        <span className="hidden text-xs text-muted-foreground sm:block">Harmonic mixing · tempo · pitch</span>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Interactive Camelot wheel" icon={Music2}>
        <p className="mb-3 text-xs text-muted-foreground">Current key is highlighted. Adjacent numbers and the relative key are harmonic-mix options.</p>
        <div className="mx-auto grid max-w-[390px] grid-cols-6 gap-2">
          {wheelItems.map((item, i) => <button type="button" key={i} aria-pressed={selectedWheel?.code===`${item.number}${item.letter}`} onClick={()=>setSelectedWheel({code:`${item.number}${item.letter}`,name:keyFor(NOTE_NAMES.findIndex((_,idx)=>keyFor(idx,item.letter==="B"?"major":"minor").code===`${item.number}${item.letter}`),item.letter==="B"?"major":"minor").name,compatible:item.compatible})} title={`${item.number}${item.letter}${item.current ? " · detected key" : item.compatible ? " · compatible" : ""}`} className={`flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${item.current ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20" : selectedWheel?.code===`${item.number}${item.letter}` ? "border-accent bg-accent/15 text-accent shadow-md" : item.compatible ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/20" : "border-border bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}><span className="font-display text-lg font-bold">{item.number}</span><span className="text-[10px]">{item.letter}</span></button>)}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted-foreground"><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-primary"/> Detected</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full border border-primary"/> Compatible</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-accent"/> Selected</span></div>
        <div className="mt-4 flex items-center justify-between rounded-lg border border-border/70 bg-background/60 px-3 py-2.5"><div><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Selected Camelot slot</p><p className="mt-0.5 text-sm font-semibold">{selectedWheel ? `${selectedWheel.code} · ${selectedWheel.name}` : `${analysis.camelot.code} · ${analysis.keyName}`}</p></div><span className="text-[10px] text-muted-foreground">{selectedWheel ? (selectedWheel.compatible?"Harmonic match":"Explore this key") : "Detected key"}</span></div>
      </Panel>

      <Panel title="Harmonic compatibility" icon={GitCompareArrows}>
        <p className="mb-3 text-sm text-muted-foreground">Choose a second track to compare key and tempo.</p>
        <input ref={secondRef} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac" className="hidden" onChange={e=>{analyzeSecond(e.target.files?.[0]);e.target.value="";}}/>
        <button onClick={()=>secondRef.current?.click()} disabled={secondStatus==="loading"} className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border bg-background/60 px-3 py-4 text-sm hover:border-primary/60 disabled:opacity-50">{secondStatus==="loading"?<Loader2 className="h-4 w-4 animate-spin"/>:<Upload className="h-4 w-4"/>}{secondStatus==="loading"?"Analyzing second track…":"Upload second track"}</button>
        {second?.error && <p className="mt-3 text-sm text-destructive">{second.error}</p>}
        {second?.result && <div className="mt-4 rounded-lg border border-border bg-background/50 p-4">
          <p className="truncate text-sm font-medium">{second.name}</p>
          <div className="mt-3 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">Key / Camelot</p><p className="mt-1 font-display text-xl font-semibold">{second.result.keyName}</p><p className="text-sm text-primary">{second.result.camelot.code}</p></div><div><p className="text-xs text-muted-foreground">Tempo</p><p className="mt-1 font-display text-xl font-semibold">{second.result.bpm || "—"} BPM</p></div></div>
          <div className="mt-3 border-t border-border pt-3"><p className="text-sm font-medium">{compatible(analysis.camelot.code, second.result.camelot.code) ? "Harmonically compatible" : "Not a direct Camelot match"}</p><p className="mt-1 text-xs text-muted-foreground">Tempo difference: {analysis.bpm && second.result.bpm ? `${Math.abs(analysis.bpm-second.result.bpm)} BPM` : "Unavailable"} · Try half/double-time matching when appropriate.</p></div>
        </div>}
      </Panel>

      <Panel title="Tempo & pitch shift calculator" icon={RotateCcw}>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-muted-foreground">Editable BPM reference<input type="number" min="1" max="400" step="0.1" value={manualBpm} onChange={e=>setManualBpm(e.target.value)} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-base text-foreground"/></label>
          <div className="text-xs text-muted-foreground">Tempo interpretations<div className="mt-1 grid grid-cols-3 gap-1">{[0.5,1,2].map(f=><div key={f} className="rounded-md border border-border bg-background p-2 text-center"><b className="block text-sm text-foreground">{bpm>0?fmt(bpm*f):"—"}</b><span>{f===.5?"Half":f===2?"Double":"Original"}</span></div>)}</div></div>
        </div>
        <label className="mt-4 block text-xs text-muted-foreground">Transpose to key<select value={targetKey} onChange={e=>setTargetKey(e.target.value)} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground">{NOTE_NAMES.flatMap(n=>[`${n} Major`,`${n} Minor`]).map(k=><option key={k}>{k}</option>)}</select></label>
        <div className="mt-3 rounded-md bg-background/70 p-3"><p className="text-xs text-muted-foreground">Pitch shift from {analysis.keyName}</p><p className="mt-1 font-display text-2xl font-semibold text-primary">{semitones===null?"—":`${semitones>0?"+":""}${semitones} semitones`}</p><p className="text-xs text-muted-foreground">{pitch===null?"Choose a valid target key":`Playback ratio ${pitch.toFixed(4)}× · ${(semitones*100).toFixed(0)} cents`}</p></div>
        <p className="mt-2 text-[11px] text-muted-foreground">The BPM field is a manual reference for half/double-time calculations. This calculates transposition; it does not alter or export audio.</p>
      </Panel>

      </div>
    </section>

    <section id="batch-analysis" className="scroll-mt-28 space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div><p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Multi-track workflow</p><h2 className="mt-1 font-display text-xl font-semibold">Batch analysis</h2></div>
        <span className="hidden text-xs text-muted-foreground sm:block">Up to 20 tracks per batch</span>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Batch analysis · up to 20 files" icon={AudioLines}>
        <p className="mb-3 text-xs text-muted-foreground">Analyze a folder of tracks locally, one file at a time. Results can be exported as JSON.</p>
        <input ref={inputRef} type="file" multiple accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac" className="hidden" onChange={e=>analyzeBatch(e.target.files)}/>
        <button onClick={()=>inputRef.current?.click()} disabled={batchBusy} className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border bg-background/60 px-3 py-4 text-sm hover:border-primary/60 disabled:opacity-50">{batchBusy?<Loader2 className="h-4 w-4 animate-spin"/>:<Plus className="h-4 w-4"/>}{batchBusy?"Processing batch":"Select multiple audio files"}</button>
        {batchProgress && <p className="mt-2 truncate text-xs text-primary">{batchProgress}</p>}
        {batch.length>0 && <><div className="mt-3 max-h-52 space-y-2 overflow-auto">{batch.map((r,i)=><div key={i} className="flex items-center justify-between gap-2 rounded-md border border-border bg-background/50 p-2 text-xs"><span className="min-w-0 truncate">{r.name}</span><span className="shrink-0 font-mono text-primary">{r.error?"Error":`${r.camelot} · ${r.bpm||"—"} BPM`}</span></div>)}</div><button onClick={exportBatch} className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-primary hover:underline"><Download className="h-3.5 w-3.5"/> Export batch JSON</button></>}
      </Panel>
      </div>
    </section>

    <section id="library" className="scroll-mt-28 space-y-4">
      <div className="border-b border-border pb-3">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Your collection</p>
        <h2 className="mt-1 font-display text-xl font-semibold">Track library</h2>
      </div>
    <Panel title="Local track library" icon={Library}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><div className="relative min-w-[180px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tracks, key, Camelot or BPM…" className="w-full rounded-md border border-border bg-background py-2 pl-9 pr-3 text-sm"/></div><button onClick={exportLibrary} disabled={!library.length} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs disabled:opacity-40"><Download className="h-3.5 w-3.5"/> Export</button></div>
      {filteredLibrary.length===0?<p className="py-6 text-center text-sm text-muted-foreground">{library.length?"No matching tracks.":"No saved tracks yet. Use “Save to library” after analyzing a track."}</p>:<div className="space-y-2">{filteredLibrary.map(t=><div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background/50 px-3 py-2"><div className="min-w-0"><p className="truncate text-sm font-medium">{t.name}</p><p className="text-xs text-muted-foreground">{t.key} · {t.duration?Math.round(t.duration/60)+" min":""}</p></div><div className="flex items-center gap-3"><span className="font-mono text-sm text-primary">{t.camelot}</span><span className="font-mono text-xs text-muted-foreground">{t.bpm||"—"} BPM</span><button onClick={()=>removeTrack(t.id)} aria-label={`Remove ${t.name}`} className="text-xs text-muted-foreground hover:text-destructive">Remove</button></div></div>)}</div>}
      <p className="mt-3 text-[11px] text-muted-foreground">Library stores analysis metadata in this browser only. Audio files are not copied or uploaded.</p>
    </Panel>
    </section>
  </div>;
}

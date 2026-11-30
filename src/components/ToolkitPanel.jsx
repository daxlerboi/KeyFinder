import { useMemo, useRef, useState } from "react";
import { analyzeAudioFile, NOTE_NAMES } from "@/lib/audioAnalysis";
import { AudioLines, BookmarkPlus, Check, Download, FileJson, GitCompareArrows, Library, Loader2, Music2, Plus, RotateCcw, Search, Trash2, Upload, Sun, Moon, Settings2, ShieldCheck } from "lucide-react";

const STORAGE_KEY = "keyfinder-library-v1";

function readAnalysisSettings() {
  const defaults = { minBpm: 70, maxBpm: 190, preferFullTempo: true, phraseBars: 8 };
  if (typeof window === "undefined") return defaults;
  try { return { ...defaults, ...JSON.parse(window.localStorage.getItem("keyfinder-analysis-settings") || "{}") }; }
  catch { return defaults; }
}

const CAMELOT = {
  major: {0:8,7:9,2:10,9:11,4:12,11:1,6:2,1:3,8:4,3:5,10:6,5:7},
  minor: {9:8,4:9,11:10,6:11,1:12,8:1,3:2,10:3,5:4,0:5,7:6,2:7}
};
const fmt = (n) => Number.isFinite(n) ? n.toFixed(1) : "—";
const parseCode = (code) => ({ number: Number.parseInt(code, 10), letter: code.slice(-1) });
const compatible = (a, b) => {
  if (!a || !b) return false;
  const x = parseCode(a), y = parseCode(b);
  const distance = Math.abs(x.number - y.number);
  return (x.letter === y.letter && (distance === 0 || distance === 1 || distance === 11)) ||
    (x.number === y.number && x.letter !== y.letter);
};
function keyForCode(code) {
  const parsed = parseCode(code);
  const mode = parsed.letter === "B" ? "major" : "minor";
  const map = CAMELOT[mode];
  const tonic = Number(Object.keys(map).find((note) => map[note] === parsed.number));
  return NOTE_NAMES[tonic] + (mode === "major" ? " Major" : " Minor");
}
function Panel({ title, icon: Icon, children, className = "" }) {
  return <section className={"group rounded-xl border border-border/80 bg-card/70 p-5 shadow-sm transition-all duration-200 hover:border-primary/25 hover:shadow-lg hover:shadow-black/5 " + className}>
    <div className="mb-4 flex items-center gap-2"><Icon className="h-4 w-4 text-primary" /><h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{title}</h3></div>
    {children}
  </section>;
}
function downloadBlob(content, type, filename) {
  const blob = new Blob([content], {type});
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function readConfirmDelete() {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem("keyfinder-confirm-delete") !== "false";
}
function readLibrary() {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value.filter((row) => row && typeof row.name === "string").map((row, index) => ({...row, id: row.id || `legacy-${index}-${row.name}`})) : [];
  } catch { return []; }
}
export function ToolkitPanel({ analysis, file, theme = "dark", onThemeToggle = () => {}, activeTool = "all" }) {
  const [library, setLibrary] = useState(readLibrary);
  const [query, setQuery] = useState("");
  const [librarySort, setLibrarySort] = useState("name");
  const [selectedTrackIds, setSelectedTrackIds] = useState([]);
  const [second, setSecond] = useState(null);
  const [secondStatus, setSecondStatus] = useState("idle");
  const [batch, setBatch] = useState([]);
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchTotal, setBatchTotal] = useState(0);
  const [batchFilter, setBatchFilter] = useState("all");
  const [manualBpm, setManualBpm] = useState("");
  const [targetKey, setTargetKey] = useState("C Major");
  const [batchProgress, setBatchProgress] = useState("");
  const [selectedWheel, setSelectedWheel] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [libraryNotice, setLibraryNotice] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(readConfirmDelete);
  const [analysisSettings, setAnalysisSettings] = useState(readAnalysisSettings);
  const [showImport, setShowImport] = useState(false);
  const inputRef = useRef(null);
  const secondRef = useRef(null);
  const importRef = useRef(null);

  const wheelItems = useMemo(() => {
    if (!analysis) return [];
    return Array.from({length:24}, (_, i) => {
      const number = i < 12 ? i + 1 : i - 11;
      const letter = i < 12 ? "A" : "B";
      const neighbors = [analysis.camelot.number, analysis.camelot.number === 12 ? 1 : analysis.camelot.number + 1, analysis.camelot.number === 1 ? 12 : analysis.camelot.number - 1];
      const compatibleSlot = letter === analysis.camelot.letter || number === analysis.camelot.number;
      return {number, letter, current: analysis.camelot.code === (number + letter), compatible: compatibleSlot && neighbors.includes(number)};
    });
  }, [analysis]);

  function persistLibrary(next) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setLibrary(next);
      setLibraryNotice("");
      return true;
    } catch {
      setLibraryNotice("Could not save: browser storage may be full or unavailable.");
      return false;
    }
  }
  function saveCurrent() {
    if (!analysis) return;
    const entry = { id: String(Date.now()) + "-" + Math.random().toString(16).slice(2), name: file?.name || "Untitled track", key: analysis.keyName, camelot: analysis.camelot.code, bpm: analysis.bpm, confidence: analysis.confidence, duration: analysis.duration, savedAt: new Date().toISOString() };
    persistLibrary([entry, ...library.filter((x) => x.name !== entry.name)].slice(0, 200));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  }
  function removeTrack(id) {
    if (confirmDelete && !window.confirm("Remove this track from your KeyFinder library?")) return;
    persistLibrary(library.filter((x) => x.id !== id));
  }
  function clearLibrary() {
    if (!library.length) return;
    if (!window.confirm("Permanently clear all saved track metadata from this browser?")) return;
    persistLibrary([]);
    setLibraryNotice("Library cleared.");
  }
  function exportLibrary() {
    const rows = selectedTrackIds.length ? library.filter((row) => selectedTrackIds.includes(row.id)) : library;
    if (!rows.length) return;
    downloadBlob(JSON.stringify(rows, null, 2), "application/json", "keyfinder-library.json");
    setLibraryNotice("Exported " + rows.length + " track(s) as JSON.");
  }
  function removeSelectedTracks() {
    const rows = library.filter((row) => selectedTrackIds.includes(row.id));
    if (!rows.length || !window.confirm("Remove " + rows.length + " selected tracks from this browser library?")) return;
    persistLibrary(library.filter((row) => !selectedTrackIds.includes(row.id)));
    setSelectedTrackIds([]);
    setLibraryNotice("Removed " + rows.length + " selected track(s).");
  }
  function importLibrary(selected) {
    if (!selected) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "[]"));
        if (!Array.isArray(parsed)) throw new Error("Expected a JSON array.");
        const valid = parsed.filter((row) => row && typeof row.name === "string" && typeof row.key === "string" && typeof row.camelot === "string");
        if (!valid.length && parsed.length) throw new Error("No valid KeyFinder tracks were found.");
        const merged = [...valid.map((row) => ({...row, id: row.id || String(Date.now()) + "-" + Math.random().toString(16).slice(2)})), ...library];
        const unique = Array.from(new Map(merged.map((row) => [row.name.toLowerCase(), row])).values()).slice(0, 200);
        persistLibrary(unique);
        setLibraryNotice("Imported " + valid.length + " track(s).");
      } catch (error) { setLibraryNotice("Import failed: " + error.message); }
    };
    reader.onerror = () => setLibraryNotice("Could not read that file.");
    reader.readAsText(selected);
  }
  async function analyzeSecond(selected) {
    if (!selected) return;
    setSecondStatus("loading"); setSecond(null);
    try {
      const result = await analyzeAudioFile(selected);
      setSecond({name:selected.name, result}); setSecondStatus("ready");
    } catch (error) {
      setSecondStatus("error"); setSecond({name:selected.name, error:error.message});
    }
  }
  async function analyzeBatch(files) {
    const picked = Array.from(files || []);
    const selected = picked.filter((f) => f && ((f.type || "").startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(f.name || "")));
    const skipped = picked.length - selected.length;
    if (!selected.length) { setLibraryNotice("No supported audio files were selected. Choose MP3, WAV, OGG, M4A, FLAC, AAC or WEBM files."); return; }
    setLibraryNotice(skipped ? "Skipped " + skipped + " unsupported file(s)." : "");
    setBatchBusy(true);
    setBatchTotal(selected.length);
    setBatchFilter("all");
    setBatch([]);
    const rows = [];
    try {
      for (let i = 0; i < selected.length; i++) {
        setBatchProgress("Analyzing " + (i + 1) + " of " + selected.length + ": " + selected[i].name);
        try {
          const result = await analyzeAudioFile(selected[i]);
          rows.push({name:selected[i].name, key:result.keyName, camelot:result.camelot.code, bpm:result.bpm, confidence:result.confidence, duration:result.duration});
        } catch (error) {
          rows.push({name:selected[i].name, error:error.message || "Analysis failed."});
        }
        setBatch([...rows]);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    } finally {
      setBatchBusy(false);
      setBatchProgress("Finished " + rows.length + " of " + selected.length + " selected file(s).");
    }
  }
  function saveBatchToLibrary() {
    const validRows = batch.filter((row) => !row.error);
    if (!validRows.length) return;
    const entries = validRows.map((row) => ({id: String(Date.now()) + "-" + Math.random().toString(16).slice(2), name: row.name, key: row.key, camelot: row.camelot, bpm: row.bpm, confidence: row.confidence, duration: row.duration, savedAt: new Date().toISOString()}));
    const merged = [...entries, ...library.filter((old) => !entries.some((entry) => entry.name.toLowerCase() === old.name.toLowerCase()))].slice(0, 200);
    persistLibrary(merged);
    setLibraryNotice("Added " + entries.length + " batch track(s) to your library.");
  }
  function exportBatch() {
    if (!batch.length) return;
    downloadBlob(JSON.stringify(batch, null, 2), "application/json", "keyfinder-batch-analysis.json");
  }
  function exportBatchCsv() {
    if (!batch.length) return;
    const columns = ["name","key","camelot","bpm","confidence","duration","error"];
    const quote = (value) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
    const csv = [columns.join(","), ...batch.map((row) => columns.map((column) => quote(row[column])).join(","))].join("\n");
    downloadBlob(csv, "text/csv;charset=utf-8", "keyfinder-batch-analysis.csv");
  }
  const filteredLibrary = library.filter((x) => [x.name,x.key,x.camelot,x.bpm].join(" ").toLowerCase().includes(query.toLowerCase())).sort((a,b) => {
    if (librarySort === "bpm") return (Number(a.bpm)||0) - (Number(b.bpm)||0);
    if (librarySort === "key") return String(a.camelot||"").localeCompare(String(b.camelot||""));
    if (librarySort === "recent") return String(b.savedAt||"").localeCompare(String(a.savedAt||""));
    return String(a.name||"").localeCompare(String(b.name||""));
  });
  const bpm = Number(manualBpm || (analysis?.bpm ?? ""));
  const target = targetKey.match(/^([A-G]#?) (Major|Minor)$/);
  const targetTonic = target ? NOTE_NAMES.indexOf(target[1]) : -1;
  const semitones = !analysis || targetTonic < 0 ? null : ((targetTonic - analysis.tonic + 18) % 12) - 6;
  const pitch = semitones === null ? null : Math.pow(2, semitones / 12);

  return <div className="mt-8 space-y-8">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs uppercase tracking-[0.2em] text-primary">Producer workspace</p><h1 className="mt-1 font-display text-2xl font-semibold">{({ "dj-tools": "DJ & harmonic tools", "batch-analysis": "Batch analysis", library: "Track library", settings: "Settings & privacy" })[activeTool] || "Tools & collection"}</h1><p className="mt-1 text-sm text-muted-foreground">Dedicated workspace · your files stay on this device.</p></div>
      {activeTool === "library" && <button type="button" onClick={saveCurrent} disabled={!analysis} className="inline-flex items-center gap-2 rounded-lg border border-primary/35 bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition-all hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-40"><BookmarkPlus className="h-4 w-4"/>{savedNotice ? "Saved to library" : "Save current track"}</button>}
    </div>

    { (activeTool === "all" || activeTool === "dj-tools") && (
    <section id="dj-tools" className="scroll-mt-28 space-y-4">
      <div className="border-b border-border pb-3"><p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Mixing workspace</p><h2 className="mt-1 font-display text-xl font-semibold">DJ tools</h2></div>
      {!analysis ? <Panel title="Track analysis required" icon={Music2}><p className="text-sm text-muted-foreground">Analyze a track in the Analyzer first. The Camelot wheel, harmonic comparison and pitch-shift calculator use that track as their reference.</p><button type="button" onClick={() => { window.location.href = "/analyzer"; }} className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Go to analyzer</button></Panel> :
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Interactive Camelot wheel" icon={Music2}>
          <p className="mb-3 text-xs text-muted-foreground">Select any slot to see its musical key and harmonic relationship to the detected track.</p>
          <div className="mx-auto grid max-w-[390px] grid-cols-6 gap-2">
            {wheelItems.map((item) => <button type="button" key={item.number + item.letter} aria-pressed={selectedWheel === item.number + item.letter} onClick={() => setSelectedWheel(item.number + item.letter)} title={item.number + item.letter + (item.current ? " · detected key" : item.compatible ? " · compatible" : "")} className={"flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition-all hover:-translate-y-0.5 hover:shadow-md " + (item.current ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20" : selectedWheel === item.number + item.letter ? "border-accent bg-accent/15 text-accent" : item.compatible ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/20" : "border-border bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground")}><span className="font-display text-lg font-bold">{item.number}</span><span className="text-[10px]">{item.letter}</span></button>)}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted-foreground"><span>● Detected</span><span>◌ Compatible</span><span>◆ Selected</span></div>
          <div className="mt-4 flex items-center justify-between rounded-lg border border-border/70 bg-background/60 px-3 py-2.5"><div><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Selected Camelot slot</p><p className="mt-0.5 text-sm font-semibold">{selectedWheel ? selectedWheel + " · " + keyForCode(selectedWheel) : analysis.camelot.code + " · " + analysis.keyName}</p></div><span className="text-[10px] text-muted-foreground">{selectedWheel ? (compatible(analysis.camelot.code, selectedWheel) ? "Harmonic match" : "Explore this key") : "Detected key"}</span></div>
          <button type="button" onClick={() => setSelectedWheel(null)} disabled={!selectedWheel} className="mt-3 text-xs text-primary hover:underline disabled:opacity-40">Reset wheel selection</button>
        </Panel>

        <Panel title="Harmonic compatibility" icon={GitCompareArrows}>
          <p className="mb-3 text-sm text-muted-foreground">Choose a second track to compare key and tempo.</p>
          <input ref={secondRef} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac" className="hidden" onChange={(e) => {analyzeSecond(e.target.files?.[0]);e.target.value="";}}/>
          <button type="button" onClick={() => secondRef.current?.click()} disabled={secondStatus === "loading"} className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border bg-background/60 px-3 py-4 text-sm hover:border-primary/60 disabled:opacity-50">{secondStatus === "loading" ? <Loader2 className="h-4 w-4 animate-spin"/> : <Upload className="h-4 w-4"/>}{secondStatus === "loading" ? "Analyzing second track…" : "Upload second track"}</button>
          {second?.error && <p role="alert" className="mt-3 text-sm text-destructive">{second.error}</p>}
          {second?.result && <div className="mt-4 rounded-lg border border-border bg-background/50 p-4"><p className="truncate text-sm font-medium">{second.name}</p><div className="mt-3 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">Key / Camelot</p><p className="mt-1 font-display text-xl font-semibold">{second.result.keyName}</p><p className="text-sm text-primary">{second.result.camelot.code}</p></div><div><p className="text-xs text-muted-foreground">Tempo</p><p className="mt-1 font-display text-xl font-semibold">{second.result.bpm || "—"} BPM</p></div></div><div className="mt-3 border-t border-border pt-3"><p className="text-sm font-medium">{compatible(analysis.camelot.code, second.result.camelot.code) ? "Harmonically compatible" : "Not a direct Camelot match"}</p><p className="mt-1 text-xs text-muted-foreground">Tempo difference: {analysis.bpm && second.result.bpm ? fmt(Math.abs(analysis.bpm-second.result.bpm)) + " BPM" : "Unavailable"} · Half/double tempo: {analysis.bpm && second.result.bpm ? (Math.min(Math.abs(analysis.bpm-second.result.bpm),Math.abs(analysis.bpm*2-second.result.bpm),Math.abs(analysis.bpm-second.result.bpm*2))).toFixed(1) + " BPM closest difference" : "Unavailable"}</p><button type="button" onClick={() => {setSecond(null);setSecondStatus("idle");}} className="mt-3 text-xs text-primary hover:underline">Remove comparison</button></div></div>}
        </Panel>

        <Panel title="Tempo & pitch shift calculator" icon={RotateCcw}>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-muted-foreground">Editable BPM reference<input type="number" min="1" max="400" step="0.1" value={manualBpm || (analysis.bpm ? String(analysis.bpm) : "")} onChange={(e) => setManualBpm(e.target.value)} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-base text-foreground"/></label>
            <div className="text-xs text-muted-foreground">Tempo interpretations<div className="mt-1 grid grid-cols-3 gap-1">{[0.5,1,2].map((factor) => <div key={factor} className="rounded-md border border-border bg-background p-2 text-center"><b className="block text-sm text-foreground">{bpm > 0 ? fmt(bpm*factor) : "—"}</b><span>{factor === 0.5 ? "Half" : factor === 2 ? "Double" : "Original"}</span></div>)}</div></div>
          </div>
          <label className="mt-4 block text-xs text-muted-foreground">Transpose to key<select value={targetKey} onChange={(e) => setTargetKey(e.target.value)} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground">{NOTE_NAMES.flatMap((note) => [note + " Major",note + " Minor"]).map((key) => <option key={key}>{key}</option>)}</select></label>
          <div className="mt-3 rounded-md bg-background/70 p-3"><p className="text-xs text-muted-foreground">Pitch shift from {analysis.keyName}</p><p className="mt-1 font-display text-2xl font-semibold text-primary">{semitones === null ? "—" : (semitones > 0 ? "+" : "") + semitones + " semitones"}</p><p className="text-xs text-muted-foreground">{pitch === null ? "Choose a valid target key" : "Playback ratio " + pitch.toFixed(4) + "× · " + (semitones*100) + " cents"}</p></div>
          <p className="mt-2 text-[11px] text-muted-foreground">This calculates transposition; it does not alter or export audio.</p>
        </Panel>
      </div>}
    </section>

    )}

    { (activeTool === "all" || activeTool === "batch-analysis") && (
    <section id="batch-analysis" className="scroll-mt-28 space-y-4">
      <div className="border-b border-border pb-3"><p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Multi-track workflow</p><h2 className="mt-1 font-display text-xl font-semibold">Batch analysis</h2><p className="mt-1 text-xs text-muted-foreground">Independent of the main analyzer · all selected tracks</p></div>
      <Panel title="Batch analysis · all selected files" icon={AudioLines}>
        <p className="mb-3 text-xs text-muted-foreground">Select multiple audio files. Every supported selected file is processed locally, one at a time to keep memory use manageable.</p>
        <input ref={inputRef} type="file" multiple accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac,.webm" className="hidden" onChange={(e) => {analyzeBatch(e.target.files);e.target.value="";}}/>
        <button type="button" onClick={() => inputRef.current?.click()} disabled={batchBusy} className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border bg-background/60 px-3 py-4 text-sm hover:border-primary/60 disabled:opacity-50">{batchBusy ? <Loader2 className="h-4 w-4 animate-spin"/> : <Plus className="h-4 w-4"/>}{batchBusy ? "Processing batch…" : "Select multiple audio files"}</button>
        {batchProgress && <div className="mt-3 rounded-lg border border-border bg-background/60 p-3"><div className="flex items-center justify-between gap-3"><p aria-live="polite" className="truncate text-xs font-medium text-foreground">{batchProgress}</p><span className="font-mono text-[10px] text-primary">{batchTotal ? Math.round(batch.length / batchTotal * 100) : 0}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-all" style={{width:(batchTotal ? batch.length / batchTotal * 100 : 0)+"%"}}/></div><div className="mt-2 flex flex-wrap gap-3 text-[10px] text-muted-foreground"><span>{batch.filter((row) => !row.error).length} successful</span><span>{batch.filter((row) => row.error).length} failed</span><span>{Math.max(0,batchTotal-batch.length)} remaining</span></div></div>}
        {libraryNotice && <p role="status" className="mt-2 text-xs text-primary">{libraryNotice}</p>}
        {batch.length > 0 && <><div className="mt-4 flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-medium">{batch.length} / {batchTotal} completed</p><p className="mt-1 text-[10px] text-muted-foreground">Results stay in this browser session until cleared</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={saveBatchToLibrary} disabled={!batch.some((row) => !row.error)} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs disabled:opacity-40"><BookmarkPlus className="h-3.5 w-3.5"/> Save results</button><button type="button" onClick={exportBatch} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs"><FileJson className="h-3.5 w-3.5"/> JSON</button><button type="button" onClick={exportBatchCsv} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs"><Download className="h-3.5 w-3.5"/> CSV</button><button type="button" onClick={() => setBatch([])} disabled={batchBusy} className="rounded-md border border-border px-3 py-2 text-xs disabled:opacity-40">Clear</button></div></div><div className="mb-2 flex flex-wrap gap-1.5">{[{id:"all",label:"All results"},{id:"success",label:"Successful"},{id:"failed",label:"Failed"}].map((filter) => <button key={filter.id} type="button" onClick={() => setBatchFilter(filter.id)} aria-pressed={batchFilter === filter.id} className={"rounded-md border px-2.5 py-1.5 text-[10px] " + (batchFilter === filter.id ? "border-primary/40 bg-primary/10 text-primary" : "border-border text-muted-foreground")}>{filter.label}</button>)}</div><div className="max-h-80 overflow-auto rounded-lg border border-border"><table className="w-full min-w-[580px] text-left text-xs"><thead className="sticky top-0 bg-secondary text-muted-foreground"><tr><th className="p-2">Track</th><th className="p-2">Status</th><th className="p-2">Key</th><th className="p-2">Camelot</th><th className="p-2">BPM</th><th className="p-2">Confidence</th></tr></thead><tbody>{batch.filter((row) => batchFilter === "all" || (batchFilter === "failed" ? Boolean(row.error) : !row.error)).map((row,i) => <tr key={row.name + i} className="border-t border-border"><td className="max-w-[180px] truncate p-2">{row.name}</td><td className={"p-2 " + (row.error ? "text-destructive" : "text-primary")}>{row.error ? "Failed" : "Complete"}</td><td className="p-2">{row.error ? row.error : row.key}</td><td className="p-2 font-mono text-primary">{row.camelot || "—"}</td><td className="p-2">{row.bpm || "—"}</td><td className="p-2">{row.confidence == null ? "—" : row.confidence + "%"}</td></tr>)}</tbody></table></div></>}
      </Panel>
    </section>

    )}

    { (activeTool === "all" || activeTool === "library") && (
    <section id="library" className="scroll-mt-28 space-y-4">
      <div className="border-b border-border pb-3"><p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Your collection</p><h2 className="mt-1 font-display text-xl font-semibold">Track library</h2></div>
      <Panel title="Local track library" icon={Library}>
        <div className="mb-3 flex flex-wrap items-center gap-2"><div className="relative min-w-[180px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tracks, key, Camelot or BPM…" className="w-full rounded-md border border-border bg-background py-2 pl-9 pr-3 text-sm"/></div><button type="button" onClick={exportLibrary} disabled={!library.length} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs disabled:opacity-40"><Download className="h-3.5 w-3.5"/> Export JSON</button><button type="button" onClick={() => importRef.current?.click()} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs"><Upload className="h-3.5 w-3.5"/> Import JSON</button><input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => {importLibrary(e.target.files?.[0]);e.target.value="";}}/></div>
        {libraryNotice && <p role="status" className="mb-3 text-xs text-primary">{libraryNotice}</p>}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{filteredLibrary.length} visible · {library.length} saved tracks</p>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Sort library" value={librarySort} onChange={(e) => setLibrarySort(e.target.value)} className="rounded-md border border-border bg-background px-3 py-2 text-xs"><option value="name">Sort: Name</option><option value="key">Sort: Camelot key</option><option value="bpm">Sort: BPM</option><option value="recent">Sort: Recently added</option></select>
            <button type="button" onClick={() => setSelectedTrackIds(filteredLibrary.map((row) => row.id))} disabled={!filteredLibrary.length} className="rounded-md border border-border px-3 py-2 text-xs disabled:opacity-40">Select visible</button>
            <button type="button" onClick={() => setSelectedTrackIds([])} disabled={!selectedTrackIds.length} className="rounded-md border border-border px-3 py-2 text-xs disabled:opacity-40">Clear selection</button>
            <button type="button" onClick={removeSelectedTracks} disabled={!selectedTrackIds.length} className="rounded-md border border-destructive/35 px-3 py-2 text-xs text-destructive disabled:opacity-40">Remove ({selectedTrackIds.length})</button>
          </div>
        </div>
        {filteredLibrary.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">{library.length ? "No matching tracks." : "No saved tracks yet. Analyze a track and choose Save current track."}</p> : <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[650px] text-left text-xs">
            <thead className="bg-secondary/70 text-[10px] uppercase tracking-wider text-muted-foreground"><tr><th className="w-9 p-3"><span className="sr-only">Select</span></th><th className="p-3">Track</th><th className="p-3">Key</th><th className="p-3">Camelot</th><th className="p-3">Tempo</th><th className="p-3">Length</th><th className="p-3">Confidence</th><th className="p-3 text-right">Action</th></tr></thead>
            <tbody>{filteredLibrary.map((track) => <tr key={track.id || track.name} className="border-t border-border/70 transition-colors hover:bg-secondary/30">
              <td className="p-3"><input type="checkbox" aria-label={"Select " + track.name} checked={selectedTrackIds.includes(track.id)} onChange={(e) => setSelectedTrackIds((old) => e.target.checked ? [...old,track.id] : old.filter((id) => id !== track.id))} className="h-3.5 w-3.5 accent-primary"/></td>
              <td className="max-w-[230px] p-3"><p className="truncate font-semibold text-foreground">{track.name}</p><p className="mt-1 text-[10px] text-muted-foreground">{track.savedAt ? new Date(track.savedAt).toLocaleDateString() : "Imported metadata"}</p></td>
              <td className="p-3 text-muted-foreground">{track.key || "—"}</td><td className="p-3"><span className="rounded-md border border-primary/20 bg-primary/8 px-2 py-1 font-mono font-semibold text-primary">{track.camelot}</span></td>
              <td className="p-3 font-mono">{track.bpm ? Number(track.bpm).toFixed(1) : "—"}</td><td className="p-3 text-muted-foreground">{track.duration ? Math.floor(track.duration/60)+":"+String(Math.floor(track.duration%60)).padStart(2,"0") : "—"}</td>
              <td className="p-3 text-muted-foreground">{track.confidence == null ? "—" : track.confidence+"%"}</td><td className="p-3 text-right"><button type="button" onClick={() => removeTrack(track.id)} aria-label={"Remove " + track.name} className="rounded-md px-2 py-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">Remove</button></td>
            </tr>)}</tbody>
          </table>
        </div>}
        <p className="mt-3 text-[11px] text-muted-foreground">Only track metadata is stored in this browser. Audio files are never copied into the library.</p>
      </Panel>
    </section>

    )}

    { (activeTool === "all" || activeTool === "settings") && (
    <section id="settings" className="scroll-mt-28 space-y-4">
      <div className="border-b border-border pb-3"><p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Preferences</p><h2 className="mt-1 font-display text-xl font-semibold">Settings</h2></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Appearance" icon={Settings2}>
          <p className="text-sm text-muted-foreground">Choose the workspace theme. Your preference is saved in this browser.</p>
          <div className="mt-4 grid grid-cols-2 gap-3"><button type="button" onClick={() => theme !== "light" && onThemeToggle()} aria-pressed={theme === "light"} className={"flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium " + (theme === "light" ? "border-primary bg-primary/10 text-primary" : "border-border bg-background hover:border-primary/40")}><Sun className="h-4 w-4"/> Light</button><button type="button" onClick={() => theme !== "dark" && onThemeToggle()} aria-pressed={theme === "dark"} className={"flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium " + (theme === "dark" ? "border-primary bg-primary/10 text-primary" : "border-border bg-background hover:border-primary/40")}><Moon className="h-4 w-4"/> Dark</button></div>
          <p className="mt-3 text-xs text-muted-foreground">Current theme: {theme === "dark" ? "Dark" : "Light"}</p>
        </Panel>
        <Panel title="DJ analysis preferences" icon={AudioLines}>
          <p className="mb-3 text-sm text-muted-foreground">Set a tempo range to reduce half/double-time ambiguity. These preferences apply to single-track, comparison and batch analysis on this device.</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-muted-foreground">Minimum BPM<input type="number" min="40" max="200" value={analysisSettings.minBpm} onChange={(e) => {const next={...analysisSettings,minBpm:Math.max(40,Math.min(200,Number(e.target.value)||40))};if(next.maxBpm<next.minBpm+10)next.maxBpm=next.minBpm+10;setAnalysisSettings(next);window.localStorage.setItem("keyfinder-analysis-settings",JSON.stringify(next));}} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"/></label>
            <label className="text-xs text-muted-foreground">Maximum BPM<input type="number" min="50" max="260" value={analysisSettings.maxBpm} onChange={(e) => {const next={...analysisSettings,maxBpm:Math.max(50,Math.min(260,Number(e.target.value)||50))};if(next.maxBpm<next.minBpm+10)next.minBpm=Math.max(40,next.maxBpm-10);setAnalysisSettings(next);window.localStorage.setItem("keyfinder-analysis-settings",JSON.stringify(next));}} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"/></label>
          </div>
          <label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" checked={analysisSettings.preferFullTempo !== false} onChange={(e) => {const next={...analysisSettings,preferFullTempo:e.target.checked};setAnalysisSettings(next);window.localStorage.setItem("keyfinder-analysis-settings",JSON.stringify(next));}} className="mt-0.5 h-4 w-4 accent-primary"/> <span>Prefer common full-time DJ tempos <span className="block text-xs text-muted-foreground">Turn off to rank tempo candidates without a genre-oriented preference.</span></span></label>
          <label className="mt-4 block text-xs text-muted-foreground">Phrase guide block size<select value={analysisSettings.phraseBars || 8} onChange={(e) => {const next={...analysisSettings,phraseBars:Number(e.target.value)};setAnalysisSettings(next);window.localStorage.setItem("keyfinder-analysis-settings",JSON.stringify(next));}} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"><option value="8">8 bars</option><option value="16">16 bars</option><option value="32">32 bars</option></select></label>
          <p className="mt-3 text-[10px] text-muted-foreground">Settings affect future analyses. Re-analyze a track after changing them.</p>
        </Panel>
        <Panel title="Library preferences" icon={Library}>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={confirmDelete} onChange={(e) => {setConfirmDelete(e.target.checked);window.localStorage.setItem("keyfinder-confirm-delete",String(e.target.checked));}} className="h-4 w-4 accent-primary"/> Ask before removing a saved track</label>
          <p className="mt-2 text-xs text-muted-foreground">This confirmation preference applies to individual removals. Clearing the entire library always asks first.</p>
          <button type="button" onClick={clearLibrary} disabled={!library.length} className="mt-4 inline-flex items-center gap-2 rounded-md border border-destructive/40 px-3 py-2 text-xs text-destructive hover:bg-destructive/10 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5"/> Clear all saved tracks ({library.length})</button>
        </Panel>
        <Panel title="Privacy & storage" icon={ShieldCheck}>
          <p className="text-sm text-muted-foreground">Key detection, BPM estimation, batch processing and second-track comparisons run locally in your browser using the Web Audio API.</p>
          <div className="mt-3 rounded-lg border border-border bg-background/60 p-3"><p className="text-xs font-medium">Stored on this device</p><p className="mt-1 text-xs text-muted-foreground">Theme preference and saved track metadata. Original audio files are not uploaded or stored by KeyFinder.</p></div>
        </Panel>
      </div>
    </section>
    )}

  </div>;
}

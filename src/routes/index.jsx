import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { analyzeAudioFile, codeToKey, formatTime } from "@/lib/audioAnalysis";
const UploadZone = lazy(() => import("@/components/UploadZone").then((module) => ({ default: module.UploadZone })));
const KeyHero = lazy(() => import("@/components/KeyHero").then((module) => ({ default: module.KeyHero })));
const WaveformBar = lazy(() => import("@/components/WaveformBar").then((module) => ({ default: module.WaveformBar })));
const ChromaVisualizer = lazy(() => import("@/components/ChromaVisualizer").then((module) => ({ default: module.ChromaVisualizer })));
const CamelotCard = lazy(() => import("@/components/CamelotCard").then((module) => ({ default: module.CamelotCard })));
const FileSpecs = lazy(() => import("@/components/FileSpecs").then((module) => ({ default: module.FileSpecs })));
import { KeyRound, RotateCcw, ShieldCheck, Loader2, Sun, Moon, AudioWaveform, SlidersHorizontal, Library, Layers3, Settings, ArrowUpRight, FolderHeart, Settings2, Activity, GitCompareArrows } from "lucide-react";
const ToolkitPanel = lazy(() => import("@/components/ToolkitPanel").then((module) => ({ default: module.ToolkitPanel })));
const SpectrumAnalyzer = lazy(() => import("@/components/SpectrumAnalyzer").then((module) => ({ default: module.SpectrumAnalyzer })));
const KeyTimeline = lazy(() => import("@/components/KeyTimeline").then((module) => ({ default: module.KeyTimeline })));
const KeyAlternatives = lazy(() => import("@/components/TrackStructure").then((module) => ({ default: module.KeyAlternatives })));
const ChordTimeline = lazy(() => import("@/components/TrackStructure").then((module) => ({ default: module.ChordTimeline })));
const PhraseEnergyGuide = lazy(() => import("@/components/TrackStructure").then((module) => ({ default: module.PhraseEnergyGuide })));
const HpcpProfile = lazy(() => import("@/components/TrackStructure").then((module) => ({ default: module.HpcpProfile })));
const WaveformStudio = lazy(() => import("@/components/WaveformStudio").then((module) => ({ default: module.WaveformStudio })));
const AudioLab = lazy(() => import("@/components/AudioLab").then((module) => ({ default: module.AudioLab })));
const MixPlanner = lazy(() => import("@/components/MixPlanner").then((module) => ({ default: module.MixPlanner })));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KeyFinder — In-Browser Musical Key Detection" },
      {
        name: "description",
        content:
          "Detect a song's musical key, Camelot code and BPM entirely in your browser. Drag in a track, get chroma analysis, confidence and harmonic mix keys — no uploads, no API key.",
      },
    ],
  }),
  component: () => <HomePage page="dashboard" />,
});

function readCachedAnalysis() {
  if (typeof window === "undefined") return null;
  try {
    const cached = JSON.parse(window.localStorage.getItem("keyfinder-last-analysis") || "null");
    if (!cached?.analysis || !Array.isArray(cached.analysis.chroma)) return null;
    return { ...cached, analysis: { ...cached.analysis, formatTime, codeToKey } };
  } catch { return null; }
}

export function HomePage({ page = "dashboard" }) {
  const [file, setFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [fileName, setFileName] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [theme, setTheme] = useState("dark");
  const workspaceItems = [{label:"Overview",path:"/",icon:KeyRound},{label:"Analyzer",path:"/analyzer",icon:AudioWaveform},{label:"DJ Tools",path:"/dj-tools",icon:SlidersHorizontal},{label:"Waveform Studio",path:"/waveform-studio",icon:AudioWaveform},{label:"Audio Lab",path:"/audio-lab",icon:Activity},{label:"Mix Planner",path:"/mix-planner",icon:GitCompareArrows},{label:"Batch",path:"/batch",icon:Layers3},{label:"Library",path:"/library",icon:Library},{label:"Settings",path:"/settings",icon:Settings}];
  const toolId = ({ "dj-tools": "dj-tools", "waveform-studio": "waveform-studio", "audio-lab": "audio-lab", "mix-planner": "mix-planner", batch: "batch-analysis", library: "library", settings: "settings" })[page];

  const audioRef = useRef(null);
  const analysisRequest = useRef(0);

  useEffect(() => {
    const cached = readCachedAnalysis();
    if (cached?.analysis) {
      setAnalysis(cached.analysis);
      setFileName(cached.fileName || "");
      setStatus("ready");
    }
  }, []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("keyfinder-theme");
    const initialTheme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : "dark";
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    window.localStorage.setItem("keyfinder-theme", nextTheme);
  };

  const handleFile = useCallback(async (selected) => {
    if (!selected) return;
    const requestId = ++analysisRequest.current;
    if (selected.size > 200 * 1024 * 1024) {
      setError("This file is larger than the 200 MB browser-analysis limit. Try a shorter or smaller audio file.");
      setStatus("error");
      setProgress(0);
      return;
    }
    setError(null);
    setAnalysis(null);
    window.localStorage.removeItem("keyfinder-last-analysis");
    setStatus("loading");
    setProgress(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setFile(selected);
    setFileName(selected.name);

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const url = URL.createObjectURL(selected);
    setAudioUrl(url);

    try {
      const result = await analyzeAudioFile(selected, {
        onProgress: (p) => { if (requestId === analysisRequest.current) setProgress(p); },
      });
      if (requestId !== analysisRequest.current) return;
      setAnalysis(result);
      setFileName(selected.name);
      try {
        const { formatTime: _formatTime, codeToKey: _codeToKey, ...serializable } = result;
        window.localStorage.setItem("keyfinder-last-analysis", JSON.stringify({ fileName: selected.name, analysis: serializable }));
      } catch { /* Keep the live result even when browser storage is unavailable. */ }
      setStatus("ready");
    } catch (err) {
      if (requestId === analysisRequest.current) {
        setError(err.message || "Analysis failed.");
        setStatus("error");
      }
    }
  }, [audioUrl]);

  const reset = useCallback(() => {
    analysisRequest.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setFile(null);
    setFileName("");
    setAudioUrl(null);
    setAnalysis(null);
    window.localStorage.removeItem("keyfinder-last-analysis");
    setStatus("idle");
    setProgress(0);
    setError(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // When a new audio URL loads, read its duration.
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !audioUrl) return;
    const onLoaded = () => setDuration(a.duration || (analysis ? analysis.duration : 0));
    const onTime = () => setCurrentTime(a.currentTime);
    const onEnd = () => setIsPlaying(false);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    a.addEventListener("loadedmetadata", onLoaded);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnd);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    return () => {
      a.removeEventListener("loadedmetadata", onLoaded);
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnd);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
    };
  }, [audioUrl, analysis]);

  function togglePlay() {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play();
    else a.pause();
  }

  function seek(fraction) {
    const a = audioRef.current;
    if (!a || !duration) return;
    a.currentTime = fraction * duration;
    setCurrentTime(a.currentTime);
  }

  const isLoading = status === "loading";
  const isReady = status === "ready" && analysis;
  const scrubProgress = duration ? currentTime / duration : 0;

  return (
    <div className="kf-app-shell min-h-screen bg-background bg-grid">
      {/* Top studio bar */}
      <header className="kf-topbar sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-7">
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#34445a] bg-[#172333] shadow-[0_2px_5px_rgba(10,20,35,0.16)]" aria-label="KeyFinder logo">
              <svg viewBox="0 0 36 36" className="h-[25px] w-[25px]" fill="none" role="img" aria-hidden="true">
                <path d="M8 7.5V28.5M8.5 18L21.5 7.5M8.5 18L21.5 28.5" stroke="#F4F7FB" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M23 12V24M28 8V28" stroke="#69A9F5" strokeWidth="2.5" strokeLinecap="round"/>
                <circle cx="28" cy="8" r="1.6" fill="#F4F7FB"/>
              </svg>
            </div>
            <div className="leading-none">
              <span className="font-display text-lg font-bold tracking-tight">KeyFinder</span>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Studio tools</p>
            </div>
          </div>
          <div className="hidden min-w-0 flex-1 items-center justify-center lg:flex"><div className="kf-header-context"><span className="kf-live-pulse"/>{page === "dashboard" ? "STUDIO OVERVIEW" : page.replaceAll("-"," ").toUpperCase()}<span className="kf-context-separator">/</span><span className="text-muted-foreground">KEYFINDER WORKSPACE</span></div></div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card/70 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs text-muted-foreground 2xl:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              100% In-Browser Analysis
            </span>
            {(isReady || isLoading) && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="kf-workspace-frame mx-auto max-w-[1680px] px-3 py-4 sm:px-5 lg:px-7 lg:py-6">
        <aside className="kf-sidebar" aria-label="Studio workspaces">
          <div className="kf-sidebar-label">WORKSPACE</div>
          {workspaceItems.map(({label,path,icon:Icon}) => <Link key={path} to={path} aria-current={page === (path === "/" ? "dashboard" : path.slice(1)) ? "page" : undefined} className={`kf-sidebar-link ${page === (path === "/" ? "dashboard" : path.slice(1)) ? "is-active" : ""}`}><Icon className="h-4 w-4"/><span>{label}</span>{page === (path === "/" ? "dashboard" : path.slice(1)) && <span className="kf-sidebar-indicator"/>}</Link>)}
          <div className="kf-sidebar-divider"/>
          <div className="kf-sidebar-label">SESSION</div>
          <div className="kf-session-card"><span className={`kf-session-dot ${isReady ? "is-ready" : isLoading ? "is-loading" : ""}`}/><div><strong>{isReady ? "Track analyzed" : isLoading ? "Analyzing audio" : "No active track"}</strong><small>{isReady ? fileName : "Local audio workspace"}</small></div></div>
          <div className="kf-sidebar-foot">PRIVATE BY DESIGN<br/><span>Audio stays on this device</span></div>
        </aside>
        <main className="kf-workspace-main min-w-0 py-2 sm:py-3">
        {page !== "dashboard" && <div className="kf-page-meta"><span className="kf-eyebrow">KEYFINDER STUDIO / {page.replaceAll("-"," ").toUpperCase()}</span><span className="kf-local-badge"><ShieldCheck className="h-3.5 w-3.5"/> LOCAL PROCESSING</span></div>}
        {page === "dashboard" && (
          <section className="space-y-8">
            <div className="kf-overview-panel rounded-xl border border-border bg-card p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">KEYFINDER / STUDIO</p>
              <h1 className="mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">Music analysis, ready for the mix.</h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">Find musical keys, BPM and harmonic matches, then organize your tracks and prepare cleaner DJ sets — all inside your browser.</p>
              <div className="mt-6 flex flex-wrap gap-3"><Link to="/analyzer" className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90"><AudioWaveform className="h-4 w-4"/> Open analyzer <ArrowUpRight className="h-4 w-4"/></Link><Link to="/dj-tools" className="inline-flex items-center gap-2 rounded-lg border border-border bg-background/70 px-5 py-3 text-sm font-medium hover:border-primary/40">Explore DJ tools</Link></div>
              {analysis && <div className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background/70 px-4 py-3 text-sm"><span className="text-muted-foreground">Last analyzed</span><strong>{fileName || "Your track"}</strong><span className="font-mono text-primary">{analysis.keyName} · {analysis.camelot.code} · {analysis.bpm || "—"} BPM</span></div>}
            </div>
            <div><div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.18em] text-primary">Studio modules</p><h2 className="mt-1 font-display text-2xl font-semibold">Everything in one place</h2></div><span className="text-xs text-muted-foreground">Choose a workspace to open it</span></div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {to:"/analyzer",title:"Key & BPM Analyzer",desc:"Upload a track to detect its musical key, tempo, confidence, waveform, chroma and spectrum.",icon:AudioWaveform,tag:"Core tool"},
                  {to:"/dj-tools",title:"DJ & Harmonic Tools",desc:"Explore the Camelot wheel, compare a second track and calculate tempo or pitch changes.",icon:SlidersHorizontal,tag:"Mix preparation"},
                  {to:"/waveform-studio",title:"Waveform Studio",desc:"Adjust a BPM-based beat grid, save hot cues and create 4–32 beat playback loops.",icon:AudioWaveform,tag:"Performance prep"},
                  {to:"/audio-lab",title:"Audio Lab",desc:"Inspect spectrum, sample peak, RMS, crest factor and relative frequency balance.",icon:Activity,tag:"Diagnostics"},
                  {to:"/mix-planner",title:"Mix Planner",desc:"Find promising next tracks from your saved library using harmonic and tempo compatibility.",icon:GitCompareArrows,tag:"Set preparation"},
                  {to:"/batch",title:"Batch Analysis",desc:"Analyze up to 20 audio files in one workflow and export results as JSON or CSV.",icon:Layers3,tag:"Multi-track"},
                  {to:"/library",title:"Track Library",desc:"Search, save, import and export your analyzed track metadata on this device.",icon:FolderHeart,tag:"Collection"},
                  {to:"/settings",title:"Settings & Privacy",desc:"Choose your theme, manage library preferences and review local storage behavior.",icon:Settings2,tag:"Preferences"},
                ].map(({to,title,desc,icon:Icon,tag})=><Link key={to} to={to} className="kf-module-card group rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary"><Icon className="h-5 w-5"/></span><span className="text-[10px] uppercase tracking-wider text-muted-foreground">{tag}</span></div><h3 className="mt-4 font-display text-lg font-semibold">{title}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">{desc}</p><span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">Open workspace <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"/></span></Link>)}
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3"><div className="rounded-xl border border-border bg-card/50 p-4"><p className="text-xs text-muted-foreground">Private by design</p><p className="mt-1 font-semibold">100% in-browser analysis</p></div><div className="rounded-xl border border-border bg-card/50 p-4"><p className="text-xs text-muted-foreground">Supported workflows</p><p className="mt-1 font-semibold">Single track + batch analysis</p></div><div className="rounded-xl border border-border bg-card/50 p-4"><p className="text-xs text-muted-foreground">For DJs & producers</p><p className="mt-1 font-semibold">Key, Camelot, BPM & harmonic mix</p></div></div>
          </section>
        )}

        {page === "analyzer" && (
          <section id="analyzer" className="space-y-6">
            <div><p className="text-xs uppercase tracking-[0.18em] text-primary">Single-track workspace</p><h1 className="mt-1 font-display text-2xl font-semibold">Key & BPM Analyzer</h1><p className="mt-1 text-sm text-muted-foreground">Select an audio file from your device or drag and drop a track here to detect its key, tempo and harmonic information.</p></div>
            {status === "idle" || status === "error" ? <Suspense fallback={<div className="kf-panel-loading" role="status">Loading analyzer…</div>}><UploadZone onFile={handleFile} error={error}/></Suspense> : isLoading ? (
              <div className="flex min-h-[340px] flex-col items-center justify-center rounded-lg border border-border bg-card/40 p-10 text-center"><Loader2 className="h-10 w-10 animate-spin text-primary"/><p className="mt-5 font-display text-xl font-semibold">Analyzing audio…</p><p className="mt-1 text-sm text-muted-foreground">{fileName || file?.name}</p><div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all" style={{width:`${Math.round(progress*100)}%`}}/></div><p className="mt-2 font-mono text-xs text-muted-foreground">{Math.round(progress*100)}%</p></div>
            ) : isReady ? (
              <Suspense fallback={<div className="kf-panel-loading" role="status">Preparing analysis results…</div>}><><KeyHero analysis={analysis} fileName={fileName || file?.name}/><div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.85fr_1fr]"><div className="space-y-6">{audioUrl ? <WaveformBar peaks={analysis.peaks} progress={scrubProgress} isPlaying={isPlaying} currentTime={currentTime} duration={duration || analysis.duration} formatTime={analysis.formatTime} onToggle={togglePlay} onSeek={seek}/> : <div className="rounded-xl border border-border bg-card/50 p-4 text-sm text-muted-foreground">Your previous analysis is restored. Re-upload the audio file to enable waveform playback after refreshing or returning to this page.</div>}<ChromaVisualizer chroma={analysis.chroma}/><HpcpProfile profile={analysis.hpcp} tuningCents={analysis.tuningCents}/><KeyTimeline segments={analysis.keyTimeline}/><KeyAlternatives candidates={analysis.keyCandidates}/><ChordTimeline segments={analysis.chordTimeline}/><PhraseEnergyGuide phrases={analysis.phraseGuide}/><SpectrumAnalyzer spectrum={analysis.spectrum} levels={analysis.levels}/></div><div className="space-y-6"><CamelotCard analysis={analysis}/><FileSpecs analysis={analysis}/></div></div></></Suspense>
            ) : null}
            {isReady && <div className="flex flex-wrap gap-3"><Link to="/library" className="rounded-lg border border-border px-4 py-2 text-sm hover:border-primary/40">Save or manage in Library</Link><button type="button" onClick={reset} className="rounded-lg border border-border px-4 py-2 text-sm hover:border-primary/40">Analyze another track</button></div>}
          </section>
        )}

        {page === "mix-planner" ? <section className="space-y-6"><Suspense fallback={<div className="kf-panel-loading" role="status">Loading Mix Planner…</div>}><MixPlanner/></Suspense></section> : page === "audio-lab" ? <section className="space-y-6"><Suspense fallback={<div className="kf-panel-loading" role="status">Loading Audio Lab…</div>}><AudioLab analysis={isReady ? analysis : null} fileName={fileName}/></Suspense></section> : page === "waveform-studio" ? <section className="space-y-6"><div><p className="text-xs uppercase tracking-[0.18em] text-primary">Performance preparation</p><h1 className="mt-1 font-display text-2xl font-semibold">Waveform Studio</h1><p className="mt-1 text-sm text-muted-foreground">Beat grid adjustment, hot cues and tempo-based loops.</p></div><Suspense fallback={<div className="kf-panel-loading" role="status">Loading Waveform Studio…</div>}><WaveformStudio analysis={isReady ? analysis : null} fileName={fileName}/></Suspense></section> : toolId && <Suspense fallback={<div className="kf-panel-loading" role="status">Loading workspace…</div>}><ToolkitPanel analysis={analysis} file={file || (fileName ? {name:fileName} : null)} theme={theme} onThemeToggle={toggleTheme} activeTool={toolId}/></Suspense>}
        <footer className="mt-12 text-center text-xs text-muted-foreground">
          KeyFinder runs entirely on your device using the Web Audio API. No files leave your browser.
        </footer>
        </main>
      </div>

      {/* Hidden audio element for playback */}
      <audio ref={audioRef} src={audioUrl || undefined} className="hidden" />
    </div>
  );
}

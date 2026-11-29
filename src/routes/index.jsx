import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { analyzeAudioFile } from "@/lib/audioAnalysis";
import { UploadZone } from "@/components/UploadZone";
import { KeyHero } from "@/components/KeyHero";
import { WaveformBar } from "@/components/WaveformBar";
import { ChromaVisualizer } from "@/components/ChromaVisualizer";
import { CamelotCard } from "@/components/CamelotCard";
import { FileSpecs } from "@/components/FileSpecs";
import { KeyRound, RotateCcw, ShieldCheck, Loader2, Sun, Moon, AudioWaveform, SlidersHorizontal, Library, Layers3, Settings } from "lucide-react";
import { ToolkitPanel } from "@/components/ToolkitPanel";
import { SpectrumAnalyzer } from "@/components/SpectrumAnalyzer";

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
  component: HomePage,
});

function HomePage() {
  const [file, setFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [theme, setTheme] = useState("dark");
  const [activeSection, setActiveSection] = useState("analyzer");
  const workspaceItems = [{label:"Analyzer",id:"analyzer",icon:AudioWaveform},{label:"DJ Tools",id:"dj-tools",icon:SlidersHorizontal},{label:"Batch",id:"batch-analysis",icon:Layers3},{label:"Library",id:"library",icon:Library},{label:"Settings",id:"settings",icon:Settings}];

  const audioRef = useRef(null);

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
    setError(null);
    setAnalysis(null);
    setStatus("loading");
    setProgress(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setFile(selected);

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const url = URL.createObjectURL(selected);
    setAudioUrl(url);

    try {
      const result = await analyzeAudioFile(selected, {
        onProgress: (p) => setProgress(p),
      });
      setAnalysis(result);
      setStatus("ready");
    } catch (err) {
      setError(err.message || "Analysis failed.");
      setStatus("error");
    }
  }, [audioUrl]);

  const reset = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setFile(null);
    setAudioUrl(null);
    setAnalysis(null);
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

  useEffect(() => {
    if (!isReady) return;
    const nodes = workspaceItems.map(item => document.getElementById(item.id)).filter(Boolean);
    if (!nodes.length) return;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => b.intersectionRatio-a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: "-18% 0px -65% 0px", threshold: [0,0.15,0.35,0.6] });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [isReady]);

  const navigateTo = id => {
    if (!isReady && id !== "analyzer") return;
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"start"});
  };

  return (
    <div className="min-h-screen bg-background bg-grid">
      {/* Top studio bar */}
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-primary/40 bg-primary/10">
              <KeyRound className="h-5 w-5 text-primary" />
            </div>
            <div className="leading-none">
              <span className="font-display text-lg font-bold tracking-tight">KeyFinder</span>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Studio tools</p>
            </div>
          </div>
          <nav aria-label="Main navigation" className="mx-4 hidden min-w-0 flex-1 items-center justify-center gap-1 xl:flex">{workspaceItems.map(({label,id,icon:Icon}) => <button key={id} type="button" onClick={()=>navigateTo(id)} disabled={!isReady && id!=="analyzer"} aria-current={activeSection===id?"page":undefined} title={!isReady && id!=="analyzer"?"Analyze a track to unlock this workspace":label} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-all ${activeSection===id?"bg-primary/10 text-primary shadow-sm":"text-muted-foreground hover:bg-secondary hover:text-foreground"} disabled:cursor-not-allowed disabled:opacity-35`}><Icon className="h-3.5 w-3.5"/>{label}</button>)}</nav>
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

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <nav aria-label="Workspace navigation" className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-border/80 bg-card/75 p-1 shadow-sm xl:hidden">{workspaceItems.map(({label,id,icon:Icon})=><button key={id} type="button" onClick={()=>navigateTo(id)} disabled={!isReady && id!=="analyzer"} aria-current={activeSection===id?"page":undefined} title={!isReady && id!=="analyzer"?"Analyze a track to unlock this workspace":label} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${activeSection===id?"bg-primary/10 text-primary":"text-muted-foreground hover:bg-secondary hover:text-foreground"} disabled:cursor-not-allowed disabled:opacity-35`}><Icon className="h-3.5 w-3.5"/>{label}</button>)}</nav>
        {/* Hero stage */}
        {status === "idle" || status === "error" ? (
          <UploadZone onFile={handleFile} error={error} />
        ) : isLoading ? (
          <div className="flex min-h-[340px] flex-col items-center justify-center rounded-lg border border-border bg-card/40 p-10 text-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="mt-5 font-display text-xl font-semibold">Analyzing audio…</p>
            <p className="mt-1 text-sm text-muted-foreground">{file?.name}</p>
            <div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-xs text-muted-foreground">{Math.round(progress * 100)}%</p>
          </div>
        ) : isReady ? (
          <KeyHero analysis={analysis} fileName={file?.name} />
        ) : null}

        {/* Main grid */}
        {isReady && (
          <section id="analyzer" className="scroll-mt-28">
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.85fr_1fr]">
            <div className="space-y-6">
              <WaveformBar
                peaks={analysis.peaks}
                progress={scrubProgress}
                isPlaying={isPlaying}
                currentTime={currentTime}
                duration={duration || analysis.duration}
                formatTime={analysis.formatTime}
                onToggle={togglePlay}
                onSeek={seek}
              />
              <ChromaVisualizer chroma={analysis.chroma} />
              <SpectrumAnalyzer spectrum={analysis.spectrum} levels={analysis.levels} />
            </div>
            <div className="space-y-6">
              <CamelotCard analysis={analysis} />
              <FileSpecs analysis={analysis} />
            </div>
          </div>
          </section>
        )}

        {isReady && <>
          <ToolkitPanel analysis={analysis} file={file} />
          <section id="settings" className="mt-8 scroll-mt-28 rounded-lg border border-border bg-card/60 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Preferences</p>
                <h2 className="mt-1 font-display text-xl font-semibold">Settings & appearance</h2>
                <p className="mt-1 text-sm text-muted-foreground">Personalize the workspace. Your audio stays on this device.</p>
              </div>
              <button type="button" onClick={toggleTheme} className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary">
                {theme === "dark" ? <Sun className="h-4 w-4"/> : <Moon className="h-4 w-4"/>}
                Switch to {theme === "dark" ? "light" : "dark"} theme
              </button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-border bg-background/60 p-3"><p className="text-sm font-medium">Appearance</p><p className="mt-1 text-xs text-muted-foreground">Current theme: {theme === "dark" ? "Dark" : "Light"}. Your choice is saved in this browser.</p></div>
              <div className="rounded-md border border-border bg-background/60 p-3"><p className="text-sm font-medium">Privacy</p><p className="mt-1 text-xs text-muted-foreground">Audio analysis runs locally in your browser. The library stores track metadata on this device.</p></div>
            </div>
          </section>
        </>}

        <footer className="mt-12 text-center text-xs text-muted-foreground">
          KeyFinder runs entirely on your device using the Web Audio API. No files leave your browser.
        </footer>
      </main>

      {/* Hidden audio element for playback */}
      <audio ref={audioRef} src={audioUrl || undefined} className="hidden" />
    </div>
  );
}

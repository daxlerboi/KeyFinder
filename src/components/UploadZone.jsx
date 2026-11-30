import { useRef, useState } from "react";
import { Upload, FileMusic, AudioLines, ShieldCheck, Music2, FileAudio, Sparkles } from "lucide-react";

export function UploadZone({ onFile, error }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const file = Array.from(e.dataTransfer.files || []).find(f => f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(f.name));
    if (file) onFile(file);
    else if (e.dataTransfer.files?.length) { setDragging(false); onFile(e.dataTransfer.files[0]); }
  }
  return (
    <div className="mx-auto max-w-5xl py-5 sm:py-10">
      <div className="mb-7 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary"><Sparkles className="h-3 w-3"/> Audio intelligence for producers</div>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">Know your track.<br/><span className="text-primary">Mix with confidence.</span></h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">Find musical key, tempo and harmonic mixing compatibility. Select a track from your device or drag and drop it here to start.</p>
      </div>
      <div onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setDragging(false);}} onDrop={handleDrop} onClick={()=>inputRef.current?.click()} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();inputRef.current?.click();}}} tabIndex={0} role="region" aria-label="Select an audio file or drag and drop one here" className={`group relative flex min-h-[270px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed px-6 py-12 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${dragging?"border-primary bg-primary/10 shadow-[0_0_45px_-15px_hsl(var(--primary)/.45)] scale-[1.01]":"border-border bg-card/65 hover:border-primary/60 hover:bg-card hover:shadow-xl hover:shadow-primary/5"}`}>
        <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{backgroundImage:"radial-gradient(circle at 50% 0%, hsl(var(--primary)/.10), transparent 55%)"}}/>
        <div className={`relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border transition-all duration-300 ${dragging?"border-primary bg-primary text-primary-foreground rotate-3 scale-110":"border-primary/20 bg-primary/10 text-primary group-hover:-translate-y-1 group-hover:shadow-lg group-hover:shadow-primary/10"}`}><FileMusic className="h-7 w-7"/></div>
        <h2 className="relative font-display text-xl font-semibold sm:text-2xl">{dragging?"Drop your track here":"Choose a track or drop it here"}</h2>
        <p className="relative mt-2 max-w-sm text-sm text-muted-foreground">Tap “Browse files” to select an audio track from your device, or drag and drop a track into this area. Your audio never leaves your browser.</p>
        <button type="button" onClick={e=>{e.stopPropagation();inputRef.current?.click();}} className="relative mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/15 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/20 active:translate-y-0"><Upload className="h-4 w-4"/> Browse files</button>
        <input ref={inputRef} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac" className="hidden" onChange={e=>{const file=e.target.files?.[0];if(file)onFile(file);e.target.value="";}}/>
        <div className="relative mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-muted-foreground"><span className="inline-flex items-center gap-1.5"><FileAudio className="h-3.5 w-3.5"/> MP3 · WAV · FLAC · OGG · M4A</span><span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-primary"/> Private, local analysis</span></div>
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[{icon:Music2,title:"Musical key",desc:"Key, Camelot code and confidence"},{icon:AudioLines,title:"Audio analysis",desc:"Waveform, chroma and spectrum"},{icon:Sparkles,title:"DJ workflow",desc:"Harmonic mixing and tempo tools"}].map(item=><div key={item.title} className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/45 p-4 transition-colors hover:border-primary/30 hover:bg-card/80"><item.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary"/><div><p className="text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-muted-foreground">{item.desc}</p></div></div>)}
      </div>
    </div>
  );
}

import { useState } from "react";
import { NOTE_NAMES } from "@/lib/audioAnalysis";
import { AudioWaveform } from "lucide-react";

export function ChromaVisualizer({ chroma }) {
  const data=chroma&&chroma.length===12?chroma:new Array(12).fill(0);
  const maxVal=Math.max(...data,0.0001);
  const tonicIdx=data.indexOf(maxVal);
  const [selected,setSelected]=useState(null);
  return (
    <section className="rounded-2xl border border-border/80 bg-card/75 p-4 shadow-sm transition-all hover:border-primary/25 hover:shadow-lg hover:shadow-black/5 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary"><AudioWaveform className="h-3.5 w-3.5"/></span><div><h3 className="text-sm font-semibold">Pitch class profile</h3><p className="text-[10px] text-muted-foreground">Relative energy across 12 notes</p></div></div>
        <span className="rounded-md border border-border bg-background/60 px-2 py-1 text-[10px] font-mono text-muted-foreground">C → B</span>
      </div>
      <div className="flex h-40 items-end gap-1.5 sm:gap-2">
        {data.map((v,i)=>{
          const height=Math.max(4,(v/maxVal)*100);
          const isTonic=i===tonicIdx&&Boolean(chroma);
          const active=selected===i;
          return <button key={i} type="button" aria-pressed={active} onClick={()=>setSelected(active?null:i)} title={NOTE_NAMES[i]+" · "+(v*100).toFixed(1)+"% relative energy"} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2 rounded-md px-0.5 py-1 transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className={"text-[9px] font-mono tabular-nums transition-opacity "+(active||isTonic?"opacity-100 text-primary":"opacity-0 group-hover:opacity-100 text-muted-foreground")}>{Math.round(v/maxVal*100)}</span>
            <div className="flex w-full flex-1 items-end"><div className={"w-full rounded-t-md transition-all duration-300 "+(active?"bg-accent shadow-[0_0_14px_hsl(var(--accent)/.3)]":isTonic?"bg-gradient-to-t from-primary to-accent":"bg-gradient-to-t from-primary/25 to-primary/65 group-hover:from-primary/45 group-hover:to-primary")} style={{height:height+"%"}}/></div>
            <span className={"text-[10px] font-mono "+(active?"font-bold text-accent":isTonic?"font-bold text-primary":"text-muted-foreground")}>{NOTE_NAMES[i]}</span>
          </button>;
        })}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-[10px] text-muted-foreground"><span>{selected!==null?"Selected pitch class: "+NOTE_NAMES[selected]:chroma?"Strongest pitch class: "+NOTE_NAMES[tonicIdx]:"No chroma data"}</span><button type="button" onClick={()=>setSelected(null)} disabled={selected===null} className="rounded px-2 py-1 text-primary transition hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-40">Clear selection</button></div>
    </section>
  );
}

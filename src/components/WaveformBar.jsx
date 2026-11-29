import { useEffect, useRef, useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Gauge, Volume2 } from "lucide-react";

export function WaveformBar({ peaks, progress, isPlaying, currentTime, duration, formatTime, onToggle, onSeek }) {
  const canvasRef = useRef(null);
  const [speed, setSpeed] = useState(1);
  useEffect(() => {
    const canvas=canvasRef.current;if(!canvas)return;
    const draw=()=>{const ctx=canvas.getContext("2d");const dpr=window.devicePixelRatio||1;const w=canvas.clientWidth;const h=canvas.clientHeight;if(!w||!h)return;canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);if(!peaks?.length)return;const mid=h/2;const bw=w/peaks.length;const playedX=progress*w;const accent=getComputedStyle(document.documentElement).getPropertyValue("--studio-accent").trim();const border=getComputedStyle(document.documentElement).getPropertyValue("--border").trim();peaks.forEach((peak,i)=>{const x=i*bw;const top=mid-peak.max*mid*.9;const bottom=mid-peak.min*mid*.9;ctx.fillStyle=x<playedX?`hsl(${accent})`:`hsl(${border})`;ctx.fillRect(x,top,Math.max(1,bw-1),Math.max(1,bottom-top));});ctx.fillStyle=`hsl(${accent})`;ctx.globalAlpha=.9;ctx.fillRect(playedX-1,0,2,h);ctx.globalAlpha=1;};
    draw();const observer=new ResizeObserver(draw);observer.observe(canvas);return()=>observer.disconnect();
  },[peaks,progress]);
  function handleSeek(e){const rect=canvasRef.current.getBoundingClientRect();onSeek(Math.min(1,Math.max(0,(e.clientX-rect.left)/rect.width)));}
  const jump=seconds=>onSeek(Math.min(1,Math.max(0,(currentTime+seconds)/(duration||1))));
  const changeSpeed=()=>setSpeed(v=>v===1?1.25:v===1.25?1.5:v===1.5?0.75:1);
  useEffect(()=>{const audio=document.querySelector("audio");if(audio)audio.playbackRate=speed;},[speed]);
  return (
    <section className="group rounded-2xl border border-border/80 bg-card/75 p-4 shadow-sm transition-all hover:border-primary/25 hover:shadow-lg hover:shadow-black/5 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Track transport</p><p className="mt-1 text-sm font-medium">Waveform overview</p></div>
        <button type="button" onClick={changeSpeed} title="Change playback speed" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/70 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary/40 hover:text-foreground"><Gauge className="h-3.5 w-3.5 text-primary"/>{speed}×</button>
      </div>
      <div className="rounded-xl border border-border/60 bg-background/55 px-2 py-3 sm:px-3">
        <canvas ref={canvasRef} onClick={handleSeek} onKeyDown={e=>{if(e.key==="ArrowLeft")jump(-5);if(e.key==="ArrowRight")jump(5);}} role="slider" aria-label="Track playback position" aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(currentTime)} tabIndex={0} className="h-24 w-full cursor-crosshair touch-pan-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"/>
        <div className="mt-1 flex justify-between px-1 font-mono text-[10px] text-muted-foreground"><span>00:00</span><span>{formatTime(duration/2)}</span><span>{formatTime(duration)}</span></div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={()=>jump(-5)} aria-label="Back five seconds" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-secondary hover:text-foreground"><SkipBack className="h-4 w-4"/></button>
          <button type="button" onClick={onToggle} aria-label={isPlaying?"Pause":"Play"} className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition hover:scale-105 hover:shadow-xl active:scale-95">{isPlaying?<Pause className="h-5 w-5"/>:<Play className="ml-0.5 h-5 w-5"/>}</button>
          <button type="button" onClick={()=>jump(5)} aria-label="Forward five seconds" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-secondary hover:text-foreground"><SkipForward className="h-4 w-4"/></button>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums"><span className="font-semibold text-foreground">{formatTime(currentTime)}</span><span className="text-muted-foreground">/ {formatTime(duration)}</span></div>
        <span className="hidden items-center gap-1.5 text-[10px] text-muted-foreground sm:inline-flex"><Volume2 className="h-3.5 w-3.5"/> Local playback</span>
      </div>
    </section>
  );
}

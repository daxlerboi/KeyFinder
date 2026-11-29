import { useEffect, useRef } from "react";
import { Play, Pause } from "lucide-react";

export function WaveformBar({ peaks, progress, isPlaying, currentTime, duration, formatTime, onToggle, onSeek }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    if (!peaks || peaks.length === 0) return;
    const mid = h / 2;
    const barWidth = w / peaks.length;
    const playedX = progress * w;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--studio-accent").trim();
    const purple = getComputedStyle(document.documentElement).getPropertyValue("--studio-purple").trim();
    const border = getComputedStyle(document.documentElement).getPropertyValue("--border").trim();

    peaks.forEach((peak, i) => {
      const x = i * barWidth;
      const top = mid - peak.max * mid * 0.92;
      const bottom = mid - peak.min * mid * 0.92;
      const played = x < playedX;
      ctx.fillStyle = played
        ? `hsl(${accent})`
        : `hsl(${border})`;
      ctx.fillRect(x, top, Math.max(1, barWidth - 1), Math.max(1, bottom - top));
    });

    // Playhead
    ctx.fillStyle = `hsl(${purple})`;
    ctx.fillRect(playedX - 1, 0, 2, h);
  }, [peaks, progress]);

  function handleSeek(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(fraction);
  }

  return (
    <div className="rounded-lg border border-border bg-card/60 p-4">
      <div className="mb-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105"
        >
          {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-0.5" />}
        </button>
        <span className="font-mono text-xs text-muted-foreground">
          {formatTime(currentTime)} <span className="text-border">/</span> {formatTime(duration)}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        onClick={handleSeek}
        className="h-20 w-full cursor-pointer"
      />
    </div>
  );
}
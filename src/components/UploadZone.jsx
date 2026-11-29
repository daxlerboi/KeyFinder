import { useRef, useState } from "react";
import { Upload, FileMusic, AudioLines } from "lucide-react";

export function UploadZone({ onFile, error }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`relative flex min-h-[340px] flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-16 text-center transition-colors ${
        dragging ? "border-primary bg-primary/5 glow-accent" : "border-border bg-card/40"
      }`}
    >
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-border bg-background">
        <FileMusic className="h-7 w-7 text-primary" />
      </div>
      <h2 className="font-display text-2xl font-semibold tracking-tight">Drop a track to analyze</h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        MP3, WAV, OGG, M4A or FLAC. Audio is decoded and analyzed entirely on your device — nothing is uploaded.
      </p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
      >
        <Upload className="h-4 w-4" /> Choose file
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
      <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
        <AudioLines className="h-3.5 w-3.5" />
        <span>100% in-browser analysis · no API key · no uploads</span>
      </div>
      {error && (
        <p className="mt-5 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
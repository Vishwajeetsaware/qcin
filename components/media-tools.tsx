"use client";

import { Check, Mic, Pencil, Square, Undo2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Records a voice note with the browser mic (MediaRecorder) and returns it as an audio File. Max 2 minutes. */
export function VoiceNoteButton({ onRecorded, className }: { onRecorded: (f: File) => void; className?: string }) {
  const rec = useRef<MediaRecorder | null>(null);
  const [secs, setSecs] = useState<number | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (secs === null) return;
    if (secs >= 120) return void rec.current?.stop();
    const t = setTimeout(() => setSecs((s) => (s === null ? s : s + 1)), 1000);
    return () => clearTimeout(t);
  }, [secs]);

  async function start() {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = r.mimeType || "audio/webm";
        const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        onRecorded(new File(chunks, `voice-note-${Date.now()}.${ext}`, { type }));
        setSecs(null);
      };
      rec.current = r;
      r.start();
      setSecs(0);
    } catch {
      setErr("Microphone not available");
    }
  }

  const recording = secs !== null;
  return (
    <button type="button" onClick={recording ? () => rec.current?.stop() : start} title={err || "Record a voice note"}
      className={cn("glass flex size-20 flex-col items-center justify-center gap-1 rounded-md text-xs transition", recording ? "text-red-500 ring-2 ring-red-500/50" : "text-muted-foreground hover:text-primary", className)}>
      {recording ? <><Square className="size-5 animate-pulse" />{`0:${String(secs).padStart(2, "0")}`}</> : <><Mic className="size-5" />{err ? "No mic" : "Voice"}</>}
    </button>
  );
}

/** Full-screen photo annotator: draw red marks with finger/mouse, returns a new JPEG File. */
export function PhotoAnnotator({ file, onSave, onClose }: { file: File; onSave: (f: File) => void; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<{ x: number; y: number }[][]>([]);
  const img = useRef<HTMLImageElement | null>(null);
  const [color, setColor] = useState("#ef4444");
  const colors = useRef<string[]>([]);

  const redraw = () => {
    const c = canvas.current!, ctx = c.getContext("2d")!;
    ctx.drawImage(img.current!, 0, 0, c.width, c.height);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(4, c.width / 150);
    strokes.current.forEach((s, i) => {
      ctx.strokeStyle = colors.current[i];
      ctx.beginPath();
      s.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    });
  };

  useEffect(() => {
    const url = URL.createObjectURL(file), i = new Image();
    i.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(i.width, i.height)); // keep uploads small
      canvas.current!.width = i.width * scale;
      canvas.current!.height = i.height * scale;
      img.current = i;
      redraw();
    };
    i.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pt = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.current!.width, y: ((e.clientY - r.top) / r.height) * canvas.current!.height };
  };
  const down = (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); strokes.current.push([pt(e)]); colors.current.push(color); };
  const move = (e: React.PointerEvent) => { if (e.buttons) { strokes.current.at(-1)?.push(pt(e)); redraw(); } };
  const save = () => canvas.current!.toBlob((b) => b && onSave(new File([b], file.name.replace(/\.\w+$/, "") + "-annotated.jpg", { type: "image/jpeg" })), "image/jpeg", 0.85);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-3" role="dialog" aria-label="Annotate photo">
      <div className="flex items-center gap-2 pb-3">
        {["#ef4444", "#facc15", "#22c55e", "#ffffff"].map((c) => (
          <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Colour ${c}`} className={cn("size-8 rounded-full border-2", color === c ? "border-white" : "border-transparent")} style={{ background: c }} />
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => { strokes.current.pop(); colors.current.pop(); redraw(); }}><Undo2 />Undo</Button>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}><X />Cancel</Button>
          <Button type="button" size="sm" onClick={save}><Check />Save</Button>
        </div>
      </div>
      <canvas ref={canvas} onPointerDown={down} onPointerMove={move} className="mx-auto max-h-full max-w-full touch-none object-contain" />
    </div>
  );
}

export const AnnotateHint = () => <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Pencil className="size-3" />Tap a photo to mark it up</span>;

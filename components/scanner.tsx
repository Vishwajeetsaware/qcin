"use client";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { motion } from "framer-motion";
import { Keyboard, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Scanner({ onResult, onClose }: { onResult: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const cb = useRef(onResult);
  cb.current = onResult;
  const [err, setErr] = useState("");
  const [manual, setManual] = useState("");

  useEffect(() => {
    let controls: IScannerControls | undefined;
    let done = false;
    new BrowserMultiFormatReader()
      .decodeFromVideoDevice(undefined, video.current!, (res, _e, c) => {
        if (res && !done) {
          done = true;
          c.stop();
          navigator.vibrate?.(60);
          cb.current(res.getText());
        }
      })
      .then((c) => (controls = c, done && c.stop()))
      .catch(() => setErr("Camera unavailable — enter the code manually below."));
    return () => { done = true; controls?.stop(); };
  }, []);

  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} className="glass w-full max-w-md rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-sans text-sm font-semibold">Scan barcode or QR</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close scanner"><X /></Button>
        </div>
        <div className="relative aspect-square overflow-hidden rounded-xl bg-black">
          <video ref={video} className="size-full object-cover" muted playsInline />
          <div className="absolute inset-10 rounded-xl border-2 border-primary/80 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
          <motion.div className="absolute inset-x-10 h-0.5 bg-primary shadow-[0_0_12px_var(--primary)]" animate={{ top: ["12%", "88%", "12%"] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} />
        </div>
        {err && <p className="mt-3 text-xs text-destructive">{err}</p>}
        <form className="mt-3 flex gap-2" onSubmit={(e) => (e.preventDefault(), manual.trim() && onResult(manual.trim()))}>
          <Input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Or type the code" />
          <Button type="submit" variant="outline" size="icon" aria-label="Use typed code"><Keyboard /></Button>
        </form>
      </motion.div>
    </motion.div>
  );
}

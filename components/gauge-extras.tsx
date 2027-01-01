"use client";
import { FileText, Printer } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";

export function GaugeLabel({ code, name, due }: { code: string; name: string; due: string | null }) {
  const [src, setSrc] = useState("");
  useEffect(() => void QRCode.toDataURL(code, { margin: 1, width: 240 }).then(setSrc), [code]);

  const print = () => {
    const w = window.open("", "_blank", "width=420,height=320");
    if (!w) return;
    w.document.write(`<html><body style="font-family:system-ui;margin:0;display:grid;place-items:center;height:100vh">
      <div style="display:flex;gap:12px;align-items:center;border:1px solid #000;padding:10px;border-radius:8px">
      <img src="${src}" width="110" height="110"/><div><div style="font:700 18px monospace">${code}</div>
      <div style="font-size:12px;max-width:170px">${name}</div><div style="font-size:11px;margin-top:6px">Cal. due: ${due ? new Date(due).toLocaleDateString() : "—"}</div></div></div>
      <script>onload=()=>{print();close()}</script></body></html>`);
    w.document.close();
  };

  return (
    <Card className="flex items-center gap-4">
      {src && <img src={src} alt={`QR code for ${code}`} className="size-24 rounded-md bg-white p-1" />}
      <div className="flex-1 space-y-2">
        <CardTitle>Gauge label</CardTitle>
        <p className="text-xs text-muted-foreground">Stick it on the gauge — inspectors scan it in measurement steps.</p>
        <Button variant="outline" size="sm" onClick={print} disabled={!src}><Printer />Print label</Button>
      </div>
    </Card>
  );
}

export function CertLink({ path }: { path: string }) {
  const open = async () => {
    const { data } = await createClient().storage.from("documents").createSignedUrl(path, 300);
    if (data) window.open(data.signedUrl, "_blank", "noopener");
  };
  return <button onClick={open} className="flex items-center gap-1 text-xs text-primary hover:underline"><FileText className="size-3" />Certificate</button>;
}

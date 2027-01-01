import { ImageResponse } from "next/og";

export const alt = "QCIN – Manufacturing Quality Control Software";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "radial-gradient(circle at 15% 10%, #0f4f4a 0%, #050b1a 55%)", color: "#e6edf7", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 700 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "linear-gradient(135deg,#2dd4bf,#3b82f6)" }} />QCIN
        </div>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, marginTop: 40, maxWidth: 980 }}>Manufacturing quality, beautifully under control.</div>
        <div style={{ fontSize: 30, color: "#8a9bb8", marginTop: 28 }}>SPC · CAPA · Inspections · Traceability · Supplier & Customer Quality</div>
      </div>
    ),
    size,
  );
}

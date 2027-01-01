"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadEightD, type EightDData } from "@/lib/eight-d-pdf";

// Customer-side 8D PDF (built from the limited portal_8d() view — no internal notes)
export function Portal8dButton({ data }: { data: EightDData }) {
  return <Button size="sm" variant="outline" onClick={() => downloadEightD(data)}><Download />Download 8D PDF</Button>;
}

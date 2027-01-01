"use client";

import { Power } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Tiny 1cm × 1cm curved power-off button pinned bottom-right on every page; opens the hidden owner console.
export function OwnerButton() {
  if (usePathname().startsWith("/owner")) return null;
  return (
    <Link href="/owner" prefetch={false} aria-label="Owner access" title="Owner access"
      className="fixed bottom-2 right-2 z-40 grid size-[1cm] place-items-center rounded-full border bg-background/70 text-muted-foreground/60 opacity-50 backdrop-blur transition hover:text-primary hover:opacity-100">
      <Power className="size-3.5" />
    </Link>
  );
}

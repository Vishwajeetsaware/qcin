"use client";
import { CloudOff, Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { onOutboxChange, pendingCount, syncOutbox } from "@/lib/inspection";

export function SyncBar() {
  const router = useRouter();
  const [pending, setPending] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const refresh = () => pendingCount().then(setPending);
    refresh();
    return onOutboxChange(refresh);
  }, []);

  if (!pending) return null;
  const sync = async () => {
    setBusy(true);
    setError("");
    try {
      if ((await syncOutbox()) > 0) router.refresh();
    } catch (e) {
      setError(navigator.onLine ? (e as Error).message : "Still offline");
    }
    setBusy(false);
  };

  return (
    <div className="glass flex items-center gap-3 rounded-lg px-4 py-3 text-sm">
      <CloudOff className="size-4 shrink-0 text-amber-500" />
      <span className="flex-1">
        {pending} inspection{pending > 1 ? "s" : ""} saved on this device, waiting to sync.{error && <span className="text-destructive"> {error}</span>}
      </span>
      <Button size="sm" variant="outline" onClick={sync} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <RefreshCw />}Sync now</Button>
    </div>
  );
}

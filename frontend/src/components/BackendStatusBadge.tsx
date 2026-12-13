"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { getHealthStatus } from "@/lib/api";

type ConnectionState = "checking" | "connected" | "offline";

export function BackendStatusBadge() {
  const [state, setState] = useState<ConnectionState>("checking");

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const data = await getHealthStatus();
        if (!cancelled) {
          setState(data.status === "ok" ? "connected" : "offline");
        }
      } catch {
        if (!cancelled) {
          setState("offline");
        }
      }
    }

    check();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "checking") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Checking Backend...
      </span>
    );
  }

  if (state === "connected") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Backend Connected
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
      <XCircle className="h-3.5 w-3.5" />
      Backend Offline
    </span>
  );
}

"use client";

import { useState } from "react";
import { CONTROL, LABEL, SECONDARY_BUTTON } from "@/components/ui";

interface ShareLinksProps {
  editToken: string;
  viewToken: string;
}

function LinkField({ label, token }: { label: string; token: string }) {
  const [status, setStatus] = useState("");
  // Only rendered after a click, so `window` is always available.
  const url = `${window.location.origin}/trips/${token}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Copied");
    } catch {
      setStatus("Select the link and copy it");
    }
  }

  return (
    <div>
      <label className={LABEL}>
        {label}
        <input readOnly value={url} onFocus={(e) => e.target.select()} className={CONTROL} />
      </label>
      <div className="mt-2 flex items-center gap-3">
        <button type="button" onClick={copy} className={SECONDARY_BUTTON}>
          Copy {label.toLowerCase()}
        </button>
        <span role="status" className="text-sm text-zinc-600 dark:text-zinc-400">
          {status}
        </span>
      </div>
    </div>
  );
}

export function ShareLinks({ editToken, viewToken }: ShareLinksProps) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <LinkField label="View link" token={viewToken} />
      <LinkField label="Edit link" token={editToken} />
      <p className="text-sm text-zinc-600 sm:col-span-2 dark:text-zinc-400">
        Anyone with the edit link can change or delete this trip. Keep a copy of it: without an
        account, a lost edit link cannot be recovered.
      </p>
    </div>
  );
}

import type { ReactNode } from "react";

interface NoticeProps {
  title: string;
  children: ReactNode;
}

/** Centred message for empty, missing and error states. */
export function Notice({ title, children }: NoticeProps) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{title}</h2>
      <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{children}</div>
    </div>
  );
}

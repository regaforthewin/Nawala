import { Compass } from "lucide-react";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-6"
      >
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-50"
        >
          <Compass aria-hidden className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
          Nawala
        </Link>
        <div className="flex gap-6 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          <Link href="/listings" className="hover:text-emerald-700 dark:hover:text-emerald-400">
            Explore
          </Link>
          <Link href="/trips/new" className="hover:text-emerald-700 dark:hover:text-emerald-400">
            Plan a trip
          </Link>
        </div>
      </nav>
    </header>
  );
}

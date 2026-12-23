"use client";

import { motion } from "framer-motion";
import { Compass } from "lucide-react";
import Link from "next/link";
import { BackendStatusBadge } from "@/components/BackendStatusBadge";

export function LandingShell() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="flex max-w-xl flex-col items-center gap-6 rounded-2xl border border-zinc-200 bg-white p-10 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
        <Compass className="h-6 w-6" />
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Nawala
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Discover places across Indonesia, from temples and volcanoes to street
          food and quiet stays, and let AI turn them into a day-by-day plan.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-3 text-sm font-medium">
        <Link
          href="/trips/new"
          className="rounded-lg bg-emerald-700 px-5 py-2.5 text-white hover:bg-emerald-800"
        >
          Plan a trip
        </Link>
        <Link
          href="/listings"
          className="rounded-lg border border-zinc-300 px-5 py-2.5 text-zinc-800 hover:border-emerald-700 dark:border-zinc-700 dark:text-zinc-200"
        >
          Explore listings
        </Link>
      </div>

      <BackendStatusBadge />
    </motion.section>
  );
}

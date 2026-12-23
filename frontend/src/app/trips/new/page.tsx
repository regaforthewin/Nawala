import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AiTripForm } from "@/components/trips/AiTripForm";
import { NewTripForm } from "@/components/trips/NewTripForm";
import { PANEL } from "@/components/ui";
import { getListingFilters } from "@/lib/api";

export const metadata: Metadata = {
  title: "Plan a trip — Nawala",
  description: "Build a day-by-day itinerary for your trip in Indonesia.",
};

const SECTION_TITLE = "text-xl font-semibold text-zinc-900 dark:text-zinc-50";

export default function NewTripPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Plan a trip
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        No account needed. You get a private link to come back to your trip.
      </p>

      <section aria-labelledby="ai-heading" className="mt-10">
        <h2 id="ai-heading" className={SECTION_TITLE}>
          Start with an AI plan
        </h2>
        <div className={`mt-4 ${PANEL}`}>
          <Suspense
            fallback={
              <div
                role="status"
                className="h-96 rounded-lg bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800"
              >
                <span className="sr-only">Loading form…</span>
              </div>
            }
          >
            <AiSection />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="manual-heading" className="mt-10">
        <h2 id="manual-heading" className={SECTION_TITLE}>
          Start with an empty trip
        </h2>
        <div className={`mt-4 ${PANEL}`}>
          <NewTripForm />
        </div>
      </section>
    </main>
  );
}

async function AiSection() {
  // Ends any prerender here, so the catch below only sees real request failures.
  await connection();
  const filters = await getListingFilters().catch((error: unknown) => {
    console.error("Could not load listing filters:", error);
    return null;
  });

  if (!filters || filters.provinces.length === 0) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        AI planning is unavailable right now. Please try again in a moment.
      </p>
    );
  }
  return <AiTripForm provinces={filters.provinces} interests={filters.tags} />;
}

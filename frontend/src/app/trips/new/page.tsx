import type { Metadata } from "next";
import { NewTripForm } from "@/components/trips/NewTripForm";
import { PANEL } from "@/components/ui";

export const metadata: Metadata = {
  title: "Plan a trip — Nawala",
  description: "Build a day-by-day itinerary for your trip in Indonesia.",
};

export default function NewTripPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Plan a trip
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        No account needed. You get a private link to come back to your trip.
      </p>
      <div className={`mt-8 ${PANEL}`}>
        <NewTripForm />
      </div>
    </main>
  );
}

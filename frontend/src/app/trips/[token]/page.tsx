import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Notice } from "@/components/Notice";
import { TripPlanner } from "@/components/trips/TripPlanner";
import { ApiError, getTrip, type Itinerary } from "@/lib/api";

// The URL is the key to the trip: keep it out of search engines and Referer headers.
export const metadata: Metadata = {
  title: "Your trip — Nawala",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function TripPage({ params }: PageProps<"/trips/[token]">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <Suspense
        fallback={
          <div
            role="status"
            className="h-96 rounded-2xl bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800"
          >
            <span className="sr-only">Loading trip…</span>
          </div>
        }
      >
        {params.then(({ token }) => (
          <Trip token={token} />
        ))}
      </Suspense>
    </main>
  );
}

async function Trip({ token }: { token: string }) {
  // Ends any prerender here, so the catch below only sees real request failures.
  await connection();

  let trip: Itinerary | null = null;
  let missing = false;
  try {
    trip = await getTrip(token);
  } catch (error) {
    missing = error instanceof ApiError && error.status === 404;
    if (!missing) console.error("Could not load trip:", error);
  }

  if (missing) notFound();
  if (!trip) {
    return (
      <Notice title="This trip is unavailable right now">
        We could not reach the server. Please try again in a moment.
      </Notice>
    );
  }
  return <TripPlanner token={token} initialTrip={trip} />;
}

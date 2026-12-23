import { ArrowLeft, Clock, MapPin, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { ListingArt } from "@/components/listings/ListingArt";
import { Notice } from "@/components/Notice";
import { ApiError, getListing, type Listing } from "@/lib/api";
import { formatDuration, formatPrice, LISTING_TYPE_LABELS } from "@/lib/format";
import { listingsHref } from "@/lib/listing-query";

type LoadResult =
  | { status: "ok"; listing: Listing }
  | { status: "missing" }
  | { status: "unavailable" };

// Shared by the metadata and the page, so each visit makes one request.
const loadListing = cache(async (slug: string): Promise<LoadResult> => {
  // Ends any prerender here, so the catch below only sees real request failures.
  await connection();
  try {
    return { status: "ok", listing: await getListing(slug) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { status: "missing" };
    }
    console.error("Could not load listing:", error);
    return { status: "unavailable" };
  }
});

export async function generateMetadata({
  params,
}: PageProps<"/listings/[slug]">): Promise<Metadata> {
  const result = await loadListing((await params).slug);
  return result.status === "ok"
    ? { title: `${result.listing.name} — Nawala`, description: result.listing.summary }
    : { title: "Listing — Nawala" };
}

export default function ListingPage({ params }: PageProps<"/listings/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <Link
        href="/listings"
        className="inline-flex items-center gap-2 text-sm text-zinc-700 hover:underline dark:text-zinc-300"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        All listings
      </Link>
      <div className="mt-6">
        <Suspense
          fallback={
            <div
              role="status"
              className="h-96 rounded-2xl bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800"
            >
              <span className="sr-only">Loading listing…</span>
            </div>
          }
        >
          {params.then(({ slug }) => (
            <ListingDetail slug={slug} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}

async function ListingDetail({ slug }: { slug: string }) {
  const result = await loadListing(slug);
  if (result.status === "missing") notFound();
  if (result.status === "unavailable") {
    return (
      <Notice title="This listing is unavailable right now">
        We could not reach the server. Please try again in a moment.
      </Notice>
    );
  }

  const { listing } = result;
  const mapUrl = `https://www.openstreetmap.org/?mlat=${listing.latitude}&mlon=${listing.longitude}#map=14/${listing.latitude}/${listing.longitude}`;

  return (
    <article>
      <ListingArt type={listing.type} className="h-48 rounded-2xl" />
      <p className="mt-6 text-sm font-medium text-zinc-600 dark:text-zinc-400">
        {LISTING_TYPE_LABELS[listing.type]}
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        {listing.name}
      </h1>
      <p className="mt-3 text-lg text-zinc-700 dark:text-zinc-300">{listing.summary}</p>

      <ul className="mt-6 space-y-3 text-sm text-zinc-800 dark:text-zinc-200">
        <li className="flex items-center gap-3">
          <MapPin aria-hidden className="h-4 w-4 shrink-0" />
          <span>
            {listing.city}, {listing.province} (
            <a href={mapUrl} target="_blank" rel="noreferrer" className="underline">
              approximate location on OpenStreetMap
            </a>
            )
          </span>
        </li>
        <li className="flex items-center gap-3">
          <Wallet aria-hidden className="h-4 w-4 shrink-0" />
          {formatPrice(listing.price)}
        </li>
        {listing.durationMinutes !== null && (
          <li className="flex items-center gap-3">
            <Clock aria-hidden className="h-4 w-4 shrink-0" />
            Allow about {formatDuration(listing.durationMinutes)}
          </li>
        )}
      </ul>

      <p className="mt-6 leading-relaxed text-zinc-700 dark:text-zinc-300">
        {listing.description}
      </p>

      <ul aria-label="Interests" className="mt-6 flex flex-wrap gap-2">
        {listing.tags.map((tag) => (
          <li key={tag}>
            <Link
              href={listingsHref({ tag, page: 1 })}
              className="inline-block rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-700 hover:border-emerald-700 hover:text-emerald-700 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-emerald-400 dark:hover:text-emerald-400"
            >
              {tag}
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}

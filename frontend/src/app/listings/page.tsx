import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ListingCard } from "@/components/listings/ListingCard";
import { ListingFilterForm } from "@/components/listings/ListingFilterForm";
import { Notice } from "@/components/Notice";
import { getListingFilters, getListings } from "@/lib/api";
import { listingsHref, parseListingQuery, toQueryString } from "@/lib/listing-query";

export const metadata: Metadata = {
  title: "Explore Indonesia — Nawala",
  description: "Browse destinations, stays, food and activities across Indonesia.",
};

type SearchParamsProp = Pick<PageProps<"/listings">, "searchParams">;

export default function ListingsPage({ searchParams }: PageProps<"/listings">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Explore Indonesia
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Destinations, stays, food and activities picked for your next trip.
      </p>
      <div className="mt-8">
        <Suspense fallback={<ResultsSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Results({ searchParams }: SearchParamsProp) {
  const query = parseListingQuery(await searchParams);
  // Ends any prerender here, so the catch below only sees real request failures.
  await connection();
  const data = await Promise.all([
    getListingFilters(),
    getListings(toQueryString(query)),
  ]).catch((error: unknown) => {
    console.error("Could not load listings:", error);
    return null;
  });

  if (!data) {
    return (
      <Notice title="Listings are unavailable right now">
        We could not reach the server. Please try again in a moment.
      </Notice>
    );
  }

  const [filters, { items, total, pageSize }] = data;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <ListingFilterForm query={query} filters={filters} />
      <p role="status" className="mt-8 text-sm text-zinc-600 dark:text-zinc-400">
        {total === 1 ? "1 result" : `${total} results`}
      </p>
      <div className="mt-4">
        {items.length > 0 ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((listing) => (
              <li key={listing.id} className="grid">
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>
        ) : total > 0 ? (
          <Notice title="There is nothing on this page">
            <Link href={listingsHref({ ...query, page: 1 })} className="underline">
              Go to the first page
            </Link>
          </Notice>
        ) : (
          <Notice title="No listings match your search">
            Try a different word or remove a filter.
          </Notice>
        )}
      </div>
      {pageCount > 1 && items.length > 0 && (
        <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-6 text-sm">
          {query.page > 1 && (
            <Link href={listingsHref({ ...query, page: query.page - 1 })} className="underline">
              Previous
            </Link>
          )}
          <span className="text-zinc-600 dark:text-zinc-400">
            Page {query.page} of {pageCount}
          </span>
          {query.page < pageCount && (
            <Link href={listingsHref({ ...query, page: query.page + 1 })} className="underline">
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading listings…</span>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="h-72 rounded-2xl bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800"
          />
        ))}
      </div>
    </div>
  );
}

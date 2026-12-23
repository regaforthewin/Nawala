import Link from "next/link";
import type { ListingSummary } from "@/lib/api";
import { formatPrice, LISTING_TYPE_LABELS } from "@/lib/format";
import { ListingArt } from "./ListingArt";

export function ListingCard({ listing }: { listing: ListingSummary }) {
  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-shadow focus-within:ring-2 focus-within:ring-emerald-600 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950">
      <ListingArt type={listing.type} className="h-28" />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          {LISTING_TYPE_LABELS[listing.type]} · {listing.city}, {listing.province}
        </p>
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">
          {/* The overlay makes the whole card clickable with a single link. */}
          <Link
            href={`/listings/${listing.slug}`}
            className="outline-none after:absolute after:inset-0"
          >
            {listing.name}
          </Link>
        </h2>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {listing.summary}
        </p>
        <p className="mt-auto pt-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">
          {formatPrice(listing.price)}
        </p>
      </div>
    </article>
  );
}

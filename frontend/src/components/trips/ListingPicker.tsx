"use client";

import { useState, type FormEvent } from "react";
import { CONTROL, ERROR_TEXT, LABEL, SECONDARY_BUTTON } from "@/components/ui";
import { describeError, getListings, type ListingPage } from "@/lib/api";
import { formatPrice, LISTING_TYPE_LABELS } from "@/lib/format";
import { toQueryString } from "@/lib/listing-query";
import { readText } from "@/lib/trips";

interface ListingPickerProps {
  disabled: boolean;
  onPick: (listingId: string) => void;
}

export function ListingPicker({ disabled, onPick }: ListingPickerProps) {
  const [results, setResults] = useState<ListingPage | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = readText(new FormData(event.currentTarget), "q") ?? undefined;
    setSearching(true);
    setError(null);
    try {
      setResults(await getListings(toQueryString({ q, page: 1 })));
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setSearching(false);
    }
  }

  return (
    <div>
      <form onSubmit={search} role="search" className="flex items-end gap-3">
        <label className={`${LABEL} flex-1`}>
          Find a place
          <input
            type="search"
            name="q"
            maxLength={100}
            placeholder="Name, city or province"
            className={CONTROL}
          />
        </label>
        <button type="submit" disabled={searching} className={SECONDARY_BUTTON}>
          {searching ? "Searching…" : "Find"}
        </button>
      </form>
      {error && (
        <p role="alert" className={`mt-3 ${ERROR_TEXT}`}>
          {error}
        </p>
      )}
      {results && (
        <>
          <p role="status" className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
            {results.total > results.items.length
              ? `Showing ${results.items.length} of ${results.total}. Search to narrow it down.`
              : `${results.total} found`}
          </p>
          <ul className="mt-2 max-h-80 divide-y divide-zinc-200 overflow-y-auto dark:divide-zinc-800">
            {results.items.map((listing) => (
              <li key={listing.id} className="flex items-center justify-between gap-4 py-3">
                <div className="text-sm">
                  <p className="font-medium text-zinc-900 dark:text-zinc-50">{listing.name}</p>
                  <p className="text-zinc-600 dark:text-zinc-400">
                    {LISTING_TYPE_LABELS[listing.type]} · {listing.city} ·{" "}
                    {formatPrice(listing.price)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onPick(listing.id)}
                  aria-label={`Add ${listing.name}`}
                  className={SECONDARY_BUTTON}
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

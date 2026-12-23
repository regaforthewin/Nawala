import type { ListingType } from "./api.ts";

export const LISTING_TYPES: ListingType[] = [
  "destination",
  "stay",
  "food",
  "activity",
];

export interface ListingQuery {
  q?: string;
  type?: ListingType;
  province?: string;
  tag?: string;
  page: number;
}

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Reads listing filters from a page URL. Empty or invalid values are dropped, so
 * a hand-edited or stale URL shows results instead of an error.
 */
export function parseListingQuery(params: SearchParams): ListingQuery {
  const text = (key: string, maxLength: number) => {
    const value = params[key];
    const first = Array.isArray(value) ? value[0] : value;
    return first?.trim().slice(0, maxLength).trim() || undefined;
  };
  const type = text("type", 20);
  const page = text("page", 10) ?? "";

  return {
    q: text("q", 100),
    type: LISTING_TYPES.find((known) => known === type),
    province: text("province", 100),
    tag: text("tag", 50),
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  };
}

/** Encodes filters for a page URL or the API, leaving out defaults. */
export function toQueryString(query: ListingQuery): string {
  const params = new URLSearchParams();
  for (const key of ["q", "type", "province", "tag"] as const) {
    const value = query[key];
    if (value) params.set(key, value);
  }
  if (query.page > 1) params.set("page", String(query.page));
  return params.toString();
}

export function listingsHref(query: ListingQuery): string {
  const search = toQueryString(query);
  return search ? `/listings?${search}` : "/listings";
}

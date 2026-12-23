export const MAX_IDR = 2_000_000_000;

const PEOPLE_PER_ROOM = 2;

/** Rough cost of a listing for the whole group, from the middle of its price range. */
export function estimateCostIdr(listing, travelers) {
  if (listing.price_unit === null) return null;
  const units = {
    person: travelers,
    night: Math.ceil(travelers / PEOPLE_PER_ROOM),
    group: 1,
  }[listing.price_unit];
  const middle = (listing.price_min_idr + listing.price_max_idr) / 2;
  return Math.min(Math.round(middle * units), MAX_IDR);
}

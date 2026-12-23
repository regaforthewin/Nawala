import type { ListingType, Price } from "./api.ts";

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function formatIdr(amount: number): string {
  return `Rp${rupiah.format(amount)}`;
}

/** Listing prices are estimates, so every non-free amount says "Est." */
export function formatPrice(price: Price | null): string {
  if (!price) return "Price unknown";
  if (price.maxIdr === 0) return "Free";

  const range =
    price.minIdr === price.maxIdr
      ? formatIdr(price.minIdr)
      : `${formatIdr(price.minIdr)}–${rupiah.format(price.maxIdr)}`;
  return `Est. ${range} / ${price.unit}`;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} hr`, rest && `${rest} min`]
    .filter(Boolean)
    .join(" ");
}

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  destination: "Destination",
  stay: "Stay",
  food: "Food",
  activity: "Activity",
};

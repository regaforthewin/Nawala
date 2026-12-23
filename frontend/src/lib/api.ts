const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const DEFAULT_TIMEOUT_MS = 10_000;
// The backend gives up on an AI plan after 55 seconds.
const GENERATE_TIMEOUT_MS = 65_000;

export interface HealthResponse {
  status: "ok";
  timestamp: string;
}

export type ListingType = "destination" | "stay" | "food" | "activity";

export interface Price {
  minIdr: number;
  maxIdr: number;
  unit: "person" | "night" | "group";
}

export interface ListingSummary {
  id: string;
  slug: string;
  type: ListingType;
  name: string;
  summary: string;
  province: string;
  city: string;
  price: Price | null;
  durationMinutes: number | null;
  tags: string[];
  imageUrl: string | null;
  imageCredit: string | null;
}

export interface Listing extends ListingSummary {
  description: string;
  latitude: number;
  longitude: number;
  sourceUrl: string | null;
  updatedAt: string;
}

export interface ListingPage {
  items: ListingSummary[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ListingFilters {
  types: ListingType[];
  provinces: string[];
  tags: string[];
}

export interface ItineraryItem {
  id: string;
  dayNumber: number;
  listing: ListingSummary | null;
  title: string;
  note: string | null;
  startTime: string | null;
  durationMinutes: number | null;
  estimatedCostIdr: number | null;
}

export interface Itinerary {
  access: "edit" | "view";
  viewToken: string | null;
  title: string;
  source: "manual" | "ai";
  startDate: string | null;
  dayCount: number;
  travelers: number;
  budgetIdr: number | null;
  estimatedTotalIdr: number;
  items: ItineraryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatedItinerary {
  editToken: string;
  itinerary: Itinerary;
}

export interface TripSettings {
  title: string;
  startDate: string | null;
  dayCount: number;
  travelers: number;
  budgetIdr: number | null;
}

export interface GenerateTripInput {
  province: string;
  dayCount: number;
  startDate: string | null;
  travelers: number;
  budgetIdr: number | null;
  interests: string[];
  notes: string | null;
  language: "en" | "id";
}

/** For a listing stop, omitted fields are filled in by the server. */
export interface ItemInput {
  dayNumber: number;
  listingId?: string | null;
  title?: string;
  note?: string | null;
  startTime?: string | null;
  durationMinutes?: number | null;
  estimatedCostIdr?: number | null;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

/** A response from the backend with a non-2xx status. */
export class ApiError extends Error {
  readonly status: number;
  readonly details: ApiErrorDetail[];

  constructor(status: number, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

/**
 * Centralized fetch wrapper for all Nawala backend API requests.
 * Throws `ApiError` for error responses, and fetch's own error when the backend
 * cannot be reached in time.
 */
export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    ...options,
    headers: {
      // Only sent with a body: on a GET it would force a CORS preflight.
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
      details?: ApiErrorDetail[];
    } | null;
    throw new ApiError(
      response.status,
      body?.error ?? `API request failed with status ${response.status}`,
      body?.details,
    );
  }

  // 204 No Content has no body to parse.
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/**
 * Checks whether the backend health endpoint is reachable.
 */
export async function getHealthStatus(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/api/health", { cache: "no-store" });
}

/** Fetches one page of listings. `query` is an encoded query string. */
export async function getListings(query: string): Promise<ListingPage> {
  return apiFetch<ListingPage>(`/api/listings?${query}`);
}

export async function getListing(slug: string): Promise<Listing> {
  return apiFetch<Listing>(`/api/listings/${encodeURIComponent(slug)}`);
}

export async function getListingFilters(): Promise<ListingFilters> {
  return apiFetch<ListingFilters>("/api/listing-filters");
}

const tripPath = (token: string) => `/api/itineraries/${encodeURIComponent(token)}`;

export async function createTrip(settings: TripSettings): Promise<CreatedItinerary> {
  return apiFetch<CreatedItinerary>("/api/itineraries", {
    method: "POST",
    body: JSON.stringify(settings),
  });
}

export async function generateTrip(input: GenerateTripInput): Promise<CreatedItinerary> {
  return apiFetch<CreatedItinerary>("/api/itineraries/generate", {
    method: "POST",
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(GENERATE_TIMEOUT_MS),
  });
}

export async function getTrip(token: string): Promise<Itinerary> {
  return apiFetch<Itinerary>(tripPath(token), { cache: "no-store" });
}

export async function updateTrip(token: string, settings: TripSettings): Promise<Itinerary> {
  return apiFetch<Itinerary>(tripPath(token), {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
}

export async function replaceTripItems(token: string, items: ItemInput[]): Promise<Itinerary> {
  return apiFetch<Itinerary>(`${tripPath(token)}/items`, {
    method: "PUT",
    body: JSON.stringify({ items }),
  });
}

export async function deleteTrip(token: string): Promise<void> {
  return apiFetch<void>(tripPath(token), { method: "DELETE" });
}

/** Turns any request failure into a message for the user. */
export function describeError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "We could not reach the server. Please try again.";
  }
  const details = error.details.map(({ field, message }) => `${field}: ${message}`);
  return details.length > 0 ? `${error.message} (${details.join("; ")})` : error.message;
}

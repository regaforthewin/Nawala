const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const DEFAULT_TIMEOUT_MS = 10_000;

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

  return (await response.json()) as T;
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

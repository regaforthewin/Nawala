# API_CONTRACT.md — Nawala Backend REST Contract

Base URL (Local): `http://localhost:5000`

## Conventions
- All request and response bodies use `application/json`. Fields are `camelCase`.
- Timestamps are ISO 8601 UTC strings. Dates are `YYYY-MM-DD`; times of day are 24-hour `HH:MM` local time.
- Money is a whole number of Indonesian rupiah, in fields ending in `Idr`.
- Unknown optional values are returned as `null`, never omitted.
- Unknown body fields and query parameters are rejected with `400`.
- Errors return `{ "error": "<message>" }`. Validation errors also include `details`:
  ```json
  {
    "error": "Validation failed",
    "details": [{ "field": "dayCount", "message": "Must be between 1 and 14" }]
  }
  ```

| Status | Meaning |
|---|---|
| `400` | Malformed JSON or invalid input |
| `403` | A view-only link was used to change an itinerary |
| `404` | Unknown route, listing or itinerary |
| `409` | Request conflicts with the current itinerary |
| `413` | Request body too large |
| `429` | Rate limit or daily AI limit reached; see the `Retry-After` header (seconds) |
| `500` | Unexpected server error |
| `502` | The AI provider failed or returned an unusable plan |
| `503` | A required service (database or AI) is unavailable or not configured |

## Status

| Endpoint | State |
|---|---|
| `GET /api/health` | Implemented |
| `GET /api/listings`, `GET /api/listings/:slug`, `GET /api/listing-filters` | Implemented |
| `/api/itineraries` (create, read, update, replace items, delete) | Implemented |
| `POST /api/itineraries/generate` | Implemented |

---

## 1. Health Check
`GET /api/health` verifies that the API server is running. It does not check the database.

**`200 OK`**
```json
{ "status": "ok", "timestamp": "2026-12-13T11:38:47.000Z" }
```

---

## 2. Listings (read-only)

Listings are curated by the team and loaded from seed data. There is no public write endpoint. Prices are rough estimates for domestic visitors and coordinates are approximate, so clients must label prices as estimates.

### Types
```ts
type ListingType = "destination" | "stay" | "food" | "activity";

interface Price {
  minIdr: number;                      // 0 means free
  maxIdr: number;
  unit: "person" | "night" | "group";
}

interface ListingSummary {
  id: string;                          // UUID, used in itinerary items
  slug: string;                        // used in URLs
  type: ListingType;
  name: string;
  summary: string;
  province: string;
  city: string;
  price: Price | null;                 // null means unknown
  durationMinutes: number | null;
  tags: string[];
  imageUrl: string | null;
  imageCredit: string | null;
}

interface Listing extends ListingSummary {
  description: string;
  latitude: number;
  longitude: number;
  sourceUrl: string | null;
  updatedAt: string;
}
```

### `GET /api/listings`
| Query | Rule |
|---|---|
| `q` | 1–100 characters; case-insensitive match on name, summary, city or province |
| `type` | One `ListingType` |
| `province` | Exact name, as returned by `/api/listing-filters` |
| `tag` | One tag |
| `maxPriceIdr` | Integer ≥ 0; compares with `price.minIdr` and excludes listings with unknown prices |
| `page` | Integer ≥ 1, default `1` |
| `pageSize` | 1–50, default `12` |

Results are ordered by name, then id. Filters combine with AND.

**`200 OK`** (a page past the end returns an empty `items`)
```json
{ "items": [], "page": 1, "pageSize": 12, "total": 0 }
```
`items` is `ListingSummary[]`. **Errors:** `400`, `503`

### `GET /api/listings/:slug`
**`200 OK`** returns a `Listing`. **Errors:** `404`, `503`

### `GET /api/listing-filters`
Values that have at least one published listing, sorted alphabetically. **Errors:** `503`

**`200 OK`**
```json
{ "types": ["destination", "food"], "provinces": ["Bali", "Jawa Barat"], "tags": ["culture", "nature"] }
```

---

## 3. Itineraries

There are no accounts. Each itinerary has two private links, both of the form `/trips/<token>` on the frontend:

| Token | Allows |
|---|---|
| Edit token | View, edit and delete |
| View token | View only; writes return `403` |

- `:token` below accepts either token. `access` in the response says which one was used.
- The edit token is random and returned only on creation. The server stores just its hash, so a lost edit link cannot be recovered.
- The view token is derived one-way from the edit token. It is returned to edit-link holders as `viewToken` and cannot be used to work out the edit token.
- An unknown or malformed token returns `404`.
- Every endpoint here can also return `503`.
- Responses under `/api/itineraries` send `Cache-Control: no-store`. Tokens must not be logged.

### Types
```ts
interface ItineraryItem {
  id: string;
  dayNumber: number;                   // 1 to dayCount
  listing: ListingSummary | null;      // null for a custom stop or a removed listing
  title: string;
  note: string | null;
  startTime: string | null;            // "HH:MM"
  durationMinutes: number | null;
  estimatedCostIdr: number | null;     // total for the whole group
}

interface Itinerary {
  access: "edit" | "view";
  viewToken: string | null;            // null when access is "view"
  title: string;
  source: "manual" | "ai";
  startDate: string | null;
  dayCount: number;
  travelers: number;
  budgetIdr: number | null;            // total for the whole group
  estimatedTotalIdr: number;           // sum of known item costs
  items: ItineraryItem[];              // ordered by day, then position in the day
  createdAt: string;
  updatedAt: string;
}

interface CreatedItinerary {
  editToken: string;
  itinerary: Itinerary;
}
```

### `POST /api/itineraries`
Creates an empty itinerary.

| Field | Rule |
|---|---|
| `title` | Required, 1–120 characters |
| `dayCount` | Required, 1–14 |
| `startDate` | Optional date or `null` |
| `travelers` | Optional, 1–20, default `1` |
| `budgetIdr` | Optional integer 0–2,000,000,000 or `null` |

**`201 Created`** returns `CreatedItinerary`. **Errors:** `400`, `429` (more than 100 created per hour from one address)

### `GET /api/itineraries/:token`
**`200 OK`** returns an `Itinerary`. **Errors:** `404`

### `PATCH /api/itineraries/:token`
Accepts any non-empty subset of the create fields. Omitted fields are unchanged.

**`200 OK`** returns the updated `Itinerary`. **Errors:** `400`, `403`, `404`, `409` (the new `dayCount` would drop days that still have items)

### `PUT /api/itineraries/:token/items`
Replaces every item in one transaction. Array order sets the order within each day, so adding, moving and deleting stops all use this endpoint. The last write wins.

```json
{
  "items": [
    {
      "dayNumber": 1,
      "listingId": "6f1c2f0e-8f0e-4f4e-9a55-0d8b8a1d7c11",
      "title": "Kebun Raya Bogor",
      "note": null,
      "startTime": "09:00",
      "durationMinutes": 180,
      "estimatedCostIdr": 50000
    }
  ]
}
```

| Field | Rule |
|---|---|
| `items` | Required, 0–100 items |
| `dayNumber` | Required, 1 to the itinerary's `dayCount` |
| `listingId` | Optional UUID of a published listing, or `null` |
| `title` | 1–160 characters; required without `listingId`, otherwise defaults to the listing name |
| `note` | Optional, up to 1000 characters, or `null` |
| `startTime` | Optional `HH:MM` or `null` |
| `durationMinutes` | Optional, 1–1440, or `null`; if omitted, taken from the listing |
| `estimatedCostIdr` | Optional integer 0–2,000,000,000 or `null`; if omitted, estimated from the listing price and number of travelers |

The estimate uses the middle of the price range, with two people per room for stays. Changing `travelers` later does not recalculate it.

Item ids change on every replace; clients must use the ids in the response.

**`200 OK`** returns the updated `Itinerary`. **Errors:** `400`, `403`, `404`

### `DELETE /api/itineraries/:token`
Permanently deletes the itinerary. **`204 No Content`**. **Errors:** `403`, `404`

---

## 4. AI Itinerary Generation

### `POST /api/itineraries/generate`
Generates and saves an itinerary with Google Gemini. The model may only choose from published listings in the requested province; the server checks every chosen listing and calculates costs from listing prices.

| Field | Rule |
|---|---|
| `province` | Required, as returned by `/api/listing-filters` |
| `dayCount` | Required, 1–7 |
| `startDate` | Optional date or `null` |
| `travelers` | Optional, 1–20, default `1` |
| `budgetIdr` | Optional integer 0–2,000,000,000 or `null` |
| `interests` | Optional, up to 10 tags |
| `notes` | Optional, up to 500 characters, or `null`; sent to Gemini |
| `language` | Optional `"id"` or `"en"`, default `"en"` |

The request is synchronous and can take up to 60 seconds. Nothing is saved on failure, or if the client disconnects first. Days may be empty when a province has few listings, and the plan may exceed the budget, so clients should compare `estimatedTotalIdr` with `budgetIdr`.

**`201 Created`** returns `CreatedItinerary` with `source: "ai"`.
**Errors:** `400`, `429` (more than 20 per hour from one address, or the global daily limit), `502`, `503` (no Gemini API key configured)

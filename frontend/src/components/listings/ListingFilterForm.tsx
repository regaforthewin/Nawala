import Form from "next/form";
import Link from "next/link";
import type { ListingFilters } from "@/lib/api";
import { LISTING_TYPE_LABELS } from "@/lib/format";
import { toQueryString, type ListingQuery } from "@/lib/listing-query";

const CONTROL =
  "mt-1 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
const LABEL = "block text-xs font-medium text-zinc-700 dark:text-zinc-300";

interface ListingFilterFormProps {
  query: ListingQuery;
  filters: ListingFilters;
}

interface FilterSelectProps {
  label: string;
  name: string;
  value: string | undefined;
  options: { value: string; label: string }[];
}

function FilterSelect({ label, name, value, options }: FilterSelectProps) {
  return (
    <label className={LABEL}>
      {label}
      <select name={name} defaultValue={value ?? ""} className={CONTROL}>
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const asOptions = (values: string[]) => values.map((value) => ({ value, label: value }));

export function ListingFilterForm({ query, filters }: ListingFilterFormProps) {
  const active = toQueryString({ ...query, page: 1 });

  return (
    <Form action="/listings" role="search" aria-label="Listings">
      {/* Remounts when the URL changes so the uncontrolled fields match it. */}
      <div
        key={active}
        className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
      >
        <label className={LABEL}>
          Search
          <input
            type="search"
            name="q"
            maxLength={100}
            defaultValue={query.q}
            placeholder="Name, city or province"
            className={CONTROL}
          />
        </label>
        <FilterSelect
          label="Type"
          name="type"
          value={query.type}
          options={filters.types.map((type) => ({
            value: type,
            label: LISTING_TYPE_LABELS[type],
          }))}
        />
        <FilterSelect
          label="Province"
          name="province"
          value={query.province}
          options={asOptions(filters.provinces)}
        />
        <FilterSelect
          label="Interest"
          name="tag"
          value={query.tag}
          options={asOptions(filters.tags)}
        />
        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="h-10 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800"
          >
            Search
          </button>
          {active && (
            <Link
              href="/listings"
              className="text-sm text-zinc-700 underline underline-offset-4 dark:text-zinc-300"
            >
              Clear
            </Link>
          )}
        </div>
      </div>
    </Form>
  );
}

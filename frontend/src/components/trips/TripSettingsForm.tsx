"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { CONTROL, ERROR_TEXT, LABEL, PRIMARY_BUTTON } from "@/components/ui";
import { describeError, type TripSettings } from "@/lib/api";
import { readNumber, readText } from "@/lib/trips";

interface TripSettingsFormProps {
  initial?: TripSettings;
  submitLabel: string;
  /** Rejections are shown in the form. */
  onSubmit: (settings: TripSettings) => Promise<void>;
  children?: ReactNode;
}

export function TripSettingsForm({
  initial,
  submitLabel,
  onSubmit,
  children,
}: TripSettingsFormProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: readText(form, "title") ?? "",
        startDate: readText(form, "startDate"),
        dayCount: readNumber(form, "dayCount") ?? 1,
        travelers: readNumber(form, "travelers") ?? 1,
        budgetIdr: readNumber(form, "budgetIdr"),
      });
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <label className={`${LABEL} sm:col-span-2`}>
        Trip name
        <input
          name="title"
          required
          maxLength={120}
          pattern=".*\S.*"
          title="Enter a name"
          defaultValue={initial?.title}
          placeholder="Long weekend in Yogyakarta"
          className={CONTROL}
        />
      </label>
      <label className={LABEL}>
        Days
        <input
          type="number"
          name="dayCount"
          required
          min={1}
          max={14}
          defaultValue={initial?.dayCount ?? 3}
          className={CONTROL}
        />
      </label>
      <label className={LABEL}>
        Start date (optional)
        <input
          type="date"
          name="startDate"
          defaultValue={initial?.startDate ?? ""}
          className={CONTROL}
        />
      </label>
      <label className={LABEL}>
        Travelers
        <input
          type="number"
          name="travelers"
          required
          min={1}
          max={20}
          defaultValue={initial?.travelers ?? 2}
          className={CONTROL}
        />
      </label>
      <label className={LABEL}>
        Total budget in rupiah (optional)
        <input
          type="number"
          name="budgetIdr"
          min={0}
          max={2_000_000_000}
          defaultValue={initial?.budgetIdr ?? ""}
          className={CONTROL}
        />
      </label>
      {error && (
        <p role="alert" className={`${ERROR_TEXT} sm:col-span-2`}>
          {error}
        </p>
      )}
      <div className="flex items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={saving} className={PRIMARY_BUTTON}>
          {saving ? "Saving…" : submitLabel}
        </button>
        {children}
      </div>
    </form>
  );
}

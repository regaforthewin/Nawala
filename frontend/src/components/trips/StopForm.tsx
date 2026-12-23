"use client";

import type { FormEvent } from "react";
import { CONTROL, LABEL, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui";
import type { ItemInput, ItineraryItem } from "@/lib/api";
import { dayLabel, readNumber, readText } from "@/lib/trips";

interface StopFormProps {
  /** The stop being edited, or undefined for a new custom stop. */
  item?: ItineraryItem;
  dayNumber: number;
  dayCount: number;
  startDate: string | null;
  disabled: boolean;
  onSave: (input: ItemInput) => void;
  onCancel: () => void;
}

export function StopForm({
  item,
  dayNumber,
  dayCount,
  startDate,
  disabled,
  onSave,
  onCancel,
}: StopFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      dayNumber: readNumber(form, "dayNumber") ?? dayNumber,
      listingId: item?.listing?.id ?? null,
      title: readText(form, "title") ?? "",
      note: readText(form, "note"),
      startTime: readText(form, "startTime"),
      durationMinutes: readNumber(form, "durationMinutes"),
      estimatedCostIdr: readNumber(form, "estimatedCostIdr"),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <label className={LABEL}>
        Stop name
        <input
          name="title"
          required
          maxLength={160}
          pattern=".*\S.*"
          title="Enter a name"
          defaultValue={item?.title}
          className={CONTROL}
        />
      </label>
      <label className={LABEL}>
        Day
        <select name="dayNumber" defaultValue={dayNumber} className={CONTROL}>
          {Array.from({ length: dayCount }, (_, i) => (
            <option key={i} value={i + 1}>
              {dayLabel(startDate, i + 1)}
            </option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        Start time
        <input
          type="time"
          name="startTime"
          defaultValue={item?.startTime ?? ""}
          className={CONTROL}
        />
      </label>
      <label className={LABEL}>
        Length in minutes
        <input
          type="number"
          name="durationMinutes"
          min={1}
          max={1440}
          defaultValue={item?.durationMinutes ?? ""}
          className={CONTROL}
        />
      </label>
      <label className={`${LABEL} sm:col-span-2`}>
        Estimated cost for everyone, in rupiah
        <input
          type="number"
          name="estimatedCostIdr"
          min={0}
          max={2_000_000_000}
          defaultValue={item?.estimatedCostIdr ?? ""}
          className={CONTROL}
        />
      </label>
      <label className={`${LABEL} sm:col-span-2`}>
        Note
        <textarea
          name="note"
          rows={2}
          maxLength={1000}
          defaultValue={item?.note ?? ""}
          className={CONTROL}
        />
      </label>
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" disabled={disabled} className={PRIMARY_BUTTON}>
          Save stop
        </button>
        <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
          Cancel
        </button>
      </div>
    </form>
  );
}

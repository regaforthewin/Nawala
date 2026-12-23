"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ERROR_TEXT, PANEL, SECONDARY_BUTTON } from "@/components/ui";
import {
  deleteTrip,
  describeError,
  replaceTripItems,
  updateTrip,
  type ItemInput,
  type Itinerary,
} from "@/lib/api";
import { formatIdr } from "@/lib/format";
import { dayLabel, moveItem, toItemInput } from "@/lib/trips";
import { ListingPicker } from "./ListingPicker";
import { ShareLinks } from "./ShareLinks";
import { StopCard } from "./StopCard";
import { StopForm } from "./StopForm";
import { TripSettingsForm } from "./TripSettingsForm";

interface TripPlannerProps {
  token: string;
  initialTrip: Itinerary;
}

/** What is open for editing. Only one thing at a time, to keep the page simple. */
type OpenPanel =
  | { kind: "settings" }
  | { kind: "share" }
  | { kind: "pick"; dayNumber: number }
  | { kind: "custom"; dayNumber: number }
  | { kind: "stop"; id: string };

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function TripPlanner({ token, initialTrip }: TripPlannerProps) {
  const router = useRouter();
  const [trip, setTrip] = useState(initialTrip);
  const [open, setOpen] = useState<OpenPanel | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canEdit = trip.access === "edit";
  const overBudget = trip.budgetIdr !== null && trip.estimatedTotalIdr > trip.budgetIdr;

  const toggle = (kind: "settings" | "share") =>
    setOpen(open?.kind === kind ? null : { kind });

  async function saveItems(items: ItemInput[]) {
    setSaving(true);
    setError(null);
    try {
      setTrip(await replaceTripItems(token, items));
      setOpen(null);
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setSaving(false);
    }
  }

  const addItem = (input: ItemInput) => saveItems([...trip.items.map(toItemInput), input]);

  function saveStop(id: string, input: ItemInput) {
    const index = trip.items.findIndex((item) => item.id === id);
    const items = trip.items.map(toItemInput);
    if (items[index].dayNumber === input.dayNumber) {
      items[index] = input;
    } else {
      // A stop moved to another day goes to the end of that day.
      items.splice(index, 1);
      items.push(input);
    }
    return saveItems(items);
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${trip.title}"? This cannot be undone.`)) return;
    setSaving(true);
    setError(null);
    try {
      await deleteTrip(token);
      router.replace("/");
    } catch (cause) {
      setError(describeError(cause));
      setSaving(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight break-words text-zinc-900 dark:text-zinc-50">
            {trip.title}
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {plural(trip.dayCount, "day")} · {plural(trip.travelers, "traveler")}
            {!canEdit && " · View only"}
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              aria-expanded={open?.kind === "share"}
              onClick={() => toggle("share")}
              className={SECONDARY_BUTTON}
            >
              Share
            </button>
            <button
              type="button"
              aria-expanded={open?.kind === "settings"}
              onClick={() => toggle("settings")}
              className={SECONDARY_BUTTON}
            >
              Trip settings
            </button>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-zinc-800 dark:text-zinc-200">
        Estimated total: <strong>{formatIdr(trip.estimatedTotalIdr)}</strong>
        {trip.budgetIdr !== null && ` of ${formatIdr(trip.budgetIdr)} budget`}
        {overBudget && (
          <span className="ml-2 font-medium text-rose-700 dark:text-rose-400">
            Over budget by {formatIdr(trip.estimatedTotalIdr - (trip.budgetIdr ?? 0))}
          </span>
        )}
      </p>

      {trip.source === "ai" && (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          This trip started as an AI suggestion. Check opening hours and prices before you go.
        </p>
      )}

      {canEdit && trip.viewToken && open?.kind === "share" && (
        <section aria-label="Share" className={`mt-6 ${PANEL}`}>
          <ShareLinks editToken={token} viewToken={trip.viewToken} />
        </section>
      )}
      {canEdit && open?.kind === "settings" && (
        <section aria-label="Trip settings" className={`mt-6 ${PANEL}`}>
          <TripSettingsForm
            initial={trip}
            submitLabel="Save settings"
            onSubmit={async (settings) => {
              setTrip(await updateTrip(token, settings));
              setOpen(null);
            }}
          >
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              className="text-sm font-medium text-rose-700 hover:underline dark:text-rose-400"
            >
              Delete trip
            </button>
          </TripSettingsForm>
        </section>
      )}

      <p role="status" className="sr-only">
        {saving ? "Saving" : ""}
      </p>
      {error && (
        <p role="alert" className={`mt-6 ${ERROR_TEXT}`}>
          {error}
        </p>
      )}

      <div className="mt-8 space-y-8">
        {Array.from({ length: trip.dayCount }, (_, i) => i + 1).map((dayNumber) => {
          const stops = trip.items.filter((item) => item.dayNumber === dayNumber);
          const label = dayLabel(trip.startDate, dayNumber);
          const formProps = {
            dayNumber,
            dayCount: trip.dayCount,
            startDate: trip.startDate,
            disabled: saving,
            onCancel: () => setOpen(null),
          };

          return (
            <section key={dayNumber} aria-label={label}>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{label}</h2>
              {stops.length === 0 && (
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Nothing planned yet.</p>
              )}
              <ol className="mt-3 space-y-3">
                {stops.map((item, index) => (
                  <li key={item.id} className={PANEL}>
                    {open?.kind === "stop" && open.id === item.id ? (
                      <StopForm
                        {...formProps}
                        item={item}
                        onSave={(input) => saveStop(item.id, input)}
                      />
                    ) : (
                      <StopCard
                        item={item}
                        actions={
                          canEdit
                            ? {
                                disabled: saving,
                                isFirst: index === 0,
                                isLast: index === stops.length - 1,
                                onMove: (step) => {
                                  const moved = moveItem(trip.items, item.id, step);
                                  if (moved) void saveItems(moved.map(toItemInput));
                                },
                                onEdit: () => setOpen({ kind: "stop", id: item.id }),
                                onRemove: () =>
                                  saveItems(
                                    trip.items
                                      .filter((other) => other.id !== item.id)
                                      .map(toItemInput),
                                  ),
                              }
                            : undefined
                        }
                      />
                    )}
                  </li>
                ))}
              </ol>
              {canEdit && (
                <div className="mt-3">
                  {open?.kind === "pick" && open.dayNumber === dayNumber ? (
                    <div className={PANEL}>
                      <ListingPicker
                        disabled={saving}
                        onPick={(listingId) => addItem({ dayNumber, listingId })}
                      />
                      <button
                        type="button"
                        onClick={() => setOpen(null)}
                        className={`mt-4 ${SECONDARY_BUTTON}`}
                      >
                        Close
                      </button>
                    </div>
                  ) : open?.kind === "custom" && open.dayNumber === dayNumber ? (
                    <div className={PANEL}>
                      <StopForm {...formProps} onSave={addItem} />
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setOpen({ kind: "pick", dayNumber })}
                        className={SECONDARY_BUTTON}
                      >
                        Add a place
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpen({ kind: "custom", dayNumber })}
                        className={SECONDARY_BUTTON}
                      >
                        Add a custom stop
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

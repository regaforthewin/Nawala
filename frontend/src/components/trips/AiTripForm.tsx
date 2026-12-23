"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CONTROL, ERROR_TEXT, LABEL, PRIMARY_BUTTON } from "@/components/ui";
import { describeError, generateTrip } from "@/lib/api";
import { readNumber, readText } from "@/lib/trips";

const MAX_INTERESTS = 10;

interface AiTripFormProps {
  provinces: string[];
  interests: string[];
}

export function AiTripForm({ provinces, interests }: AiTripFormProps) {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);

  const toggleInterest = (tag: string) =>
    setChosen(chosen.includes(tag) ? chosen.filter((t) => t !== tag) : [...chosen, tag]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setGenerating(true);
    setError(null);
    try {
      const { editToken } = await generateTrip({
        province: readText(form, "province") ?? "",
        dayCount: readNumber(form, "dayCount") ?? 1,
        startDate: readText(form, "startDate"),
        travelers: readNumber(form, "travelers") ?? 1,
        budgetIdr: readNumber(form, "budgetIdr"),
        interests: chosen,
        notes: readText(form, "notes"),
        language: form.get("language") === "id" ? "id" : "en",
      });
      router.push(`/trips/${editToken}`);
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setGenerating(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <label className={LABEL}>
        Province
        <select name="province" required className={CONTROL}>
          {provinces.map((province) => (
            <option key={province}>{province}</option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        Days (up to 7)
        <input
          type="number"
          name="dayCount"
          required
          min={1}
          max={7}
          defaultValue={3}
          className={CONTROL}
        />
      </label>
      <label className={LABEL}>
        Start date (optional)
        <input type="date" name="startDate" className={CONTROL} />
      </label>
      <label className={LABEL}>
        Travelers
        <input
          type="number"
          name="travelers"
          required
          min={1}
          max={20}
          defaultValue={2}
          className={CONTROL}
        />
      </label>
      <label className={LABEL}>
        Total budget in rupiah (optional)
        <input type="number" name="budgetIdr" min={0} max={2_000_000_000} className={CONTROL} />
      </label>
      <label className={LABEL}>
        Language of the plan
        <select name="language" className={CONTROL}>
          <option value="en">English</option>
          <option value="id">Bahasa Indonesia</option>
        </select>
      </label>
      <fieldset className="sm:col-span-2">
        <legend className={LABEL}>Interests (up to {MAX_INTERESTS})</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {interests.map((tag) => (
            <label
              key={tag}
              className="cursor-pointer rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-700 select-none has-checked:border-emerald-700 has-checked:bg-emerald-700 has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-emerald-600 has-focus-visible:ring-offset-2 has-disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300"
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={chosen.includes(tag)}
                disabled={!chosen.includes(tag) && chosen.length >= MAX_INTERESTS}
                onChange={() => toggleInterest(tag)}
              />
              {tag}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={`${LABEL} sm:col-span-2`}>
        Anything else? (optional)
        <textarea
          name="notes"
          rows={3}
          maxLength={500}
          placeholder="We are traveling with a toddler and prefer slow mornings"
          className={CONTROL}
        />
      </label>
      <p className="text-xs text-zinc-600 sm:col-span-2 dark:text-zinc-400">
        Your answers are sent to Google Gemini to make the plan. Please leave out personal details.
      </p>
      {error && (
        <p role="alert" className={`${ERROR_TEXT} sm:col-span-2`}>
          {error}
        </p>
      )}
      <div className="flex items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={generating} className={PRIMARY_BUTTON}>
          {generating ? "Planning…" : "Plan it for me"}
        </button>
        <span role="status" className="text-sm text-zinc-600 dark:text-zinc-400">
          {generating && "This can take up to a minute."}
        </span>
      </div>
    </form>
  );
}

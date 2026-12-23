import { ArrowDown, ArrowUp, Pencil, Trash2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ItineraryItem } from "@/lib/api";
import { formatDuration, formatIdr } from "@/lib/format";

interface StopActions {
  disabled: boolean;
  isFirst: boolean;
  isLast: boolean;
  onMove: (step: -1 | 1) => void;
  onEdit: () => void;
  onRemove: () => void;
}

interface StopCardProps {
  item: ItineraryItem;
  /** Omitted for read-only trips. */
  actions?: StopActions;
}

interface IconButtonProps {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onClick: () => void;
}

function IconButton({ icon: Icon, label, disabled, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
    >
      <Icon aria-hidden className="h-4 w-4" />
    </button>
  );
}

export function StopCard({ item, actions }: StopCardProps) {
  const facts = [
    item.startTime,
    item.durationMinutes !== null && formatDuration(item.durationMinutes),
    item.estimatedCostIdr !== null &&
      (item.estimatedCostIdr === 0 ? "Free" : `Est. ${formatIdr(item.estimatedCostIdr)}`),
  ].filter(Boolean);

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-medium break-words text-zinc-900 dark:text-zinc-50">
          {item.listing ? (
            <Link href={`/listings/${item.listing.slug}`} className="hover:underline">
              {item.title}
            </Link>
          ) : (
            item.title
          )}
        </p>
        {facts.length > 0 && (
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{facts.join(" · ")}</p>
        )}
        {item.note && (
          <p className="mt-2 text-sm break-words whitespace-pre-line text-zinc-700 dark:text-zinc-300">
            {item.note}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex">
          <IconButton
            icon={ArrowUp}
            label={`Move ${item.title} up`}
            disabled={actions.disabled || actions.isFirst}
            onClick={() => actions.onMove(-1)}
          />
          <IconButton
            icon={ArrowDown}
            label={`Move ${item.title} down`}
            disabled={actions.disabled || actions.isLast}
            onClick={() => actions.onMove(1)}
          />
          <IconButton
            icon={Pencil}
            label={`Edit ${item.title}`}
            disabled={actions.disabled}
            onClick={actions.onEdit}
          />
          <IconButton
            icon={Trash2}
            label={`Remove ${item.title}`}
            disabled={actions.disabled}
            onClick={actions.onRemove}
          />
        </div>
      )}
    </div>
  );
}

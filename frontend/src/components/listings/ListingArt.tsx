import { BedDouble, Landmark, Tickets, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { ListingType } from "@/lib/api";

const ART: Record<ListingType, { icon: LucideIcon; className: string }> = {
  destination: {
    icon: Landmark,
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  stay: {
    icon: BedDouble,
    className: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
  },
  food: {
    icon: UtensilsCrossed,
    className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  activity: {
    icon: Tickets,
    className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  },
};

interface ListingArtProps {
  type: ListingType;
  className?: string;
}

/** Colour and icon for a listing type, standing in until listings have photos. */
export function ListingArt({ type, className = "" }: ListingArtProps) {
  const { icon: Icon, className: colours } = ART[type];
  return (
    <div aria-hidden className={`flex items-center justify-center ${colours} ${className}`}>
      <Icon className="h-8 w-8" strokeWidth={1.5} />
    </div>
  );
}

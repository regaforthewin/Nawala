"use client";

import { useRouter } from "next/navigation";
import { createTrip } from "@/lib/api";
import { TripSettingsForm } from "./TripSettingsForm";

export function NewTripForm() {
  const router = useRouter();

  return (
    <TripSettingsForm
      submitLabel="Create trip"
      onSubmit={async (settings) => {
        const { editToken } = await createTrip(settings);
        router.push(`/trips/${editToken}`);
      }}
    />
  );
}

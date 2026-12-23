import Link from "next/link";
import { Notice } from "@/components/Notice";

export default function TripNotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <Notice title="We could not find that trip">
        <p>The link may be incomplete, or the trip may have been deleted.</p>
        <Link href="/trips/new" className="mt-2 inline-block underline">
          Plan a new trip
        </Link>
      </Notice>
    </main>
  );
}

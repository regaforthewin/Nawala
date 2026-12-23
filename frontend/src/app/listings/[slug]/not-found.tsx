import Link from "next/link";
import { Notice } from "@/components/Notice";

export default function ListingNotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <Notice title="We could not find that listing">
        <Link href="/listings" className="underline">
          Browse all listings
        </Link>
      </Notice>
    </main>
  );
}

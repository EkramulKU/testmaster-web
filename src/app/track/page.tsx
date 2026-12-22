import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import TrackOrderClient from "@/components/TrackOrderClient";

export const dynamic = "force-dynamic";

export default function TrackPage() {
  return (
    <>
      <Navbar publisherName="Test Master" />
      <main className="flex-1 bg-cream">
        <Suspense
          fallback={
            <div className="py-20 text-center text-navy">লোড হচ্ছে...</div>
          }
        >
          <TrackOrderClient />
        </Suspense>
      </main>
    </>
  );
}

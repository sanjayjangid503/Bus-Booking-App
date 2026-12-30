import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/app/guards/RequireAuth";
import { TicketDetails, TicketSkeleton } from "@/components/Client/Bookings/TicketDetails";

export const metadata: Metadata = { title: "Your ticket" };

export default function TicketPage() {
  return (
    <Suspense fallback={<TicketSkeleton />}>
      <RequireAuth fallback={<TicketSkeleton />}>
        <TicketDetails />
      </RequireAuth>
    </Suspense>
  );
}

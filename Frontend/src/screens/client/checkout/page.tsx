import type { Metadata } from "next";
import { RequireAuth } from "@/app/guards/RequireAuth";
import { Checkout, CheckoutSkeleton } from "@/components/Client/Checkout/Checkout";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <RequireAuth fallback={<CheckoutSkeleton />}>
      <Checkout />
    </RequireAuth>
  );
}

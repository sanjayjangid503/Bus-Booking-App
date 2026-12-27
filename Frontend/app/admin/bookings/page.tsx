import { BookingsTable } from "@/components/admin/BookingsTable";
import { Heading } from "@/components/admin/Shared";
export default function BookingsPage() {
  return <><Heading title="Bookings" description="Search trips and customers, inspect passengers and manage booking status." /><BookingsTable /></>;
}

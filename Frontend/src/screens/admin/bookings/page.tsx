import { BookingsTable } from "@/components/Admin/Bookings/BookingsTable";
import { Heading } from "@/components/Shared/Workspace/Shared";
export default function BookingsPage() {
  return <><Heading title="Bookings" description="Search trips and customers, inspect passengers and manage booking status." /><BookingsTable /></>;
}

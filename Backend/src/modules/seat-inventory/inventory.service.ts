import type { ClientSession } from "mongoose";
import Bus from "../fleet/Bus.model.js";
import Route from "../bus-routes/Route.model.js";

export function departureAt(date: string, time: string) {
    return new Date(date + "T" + time + ":00+05:30");
}
export async function bookableBus(busId: string, date: string, session: ClientSession) {
    // Shared writes serialize admin changes with booking and seat-lock transactions.
    const bus = await Bus.findOneAndUpdate(
        { _id: busId, isActive: { $ne: false } },
        { $inc: { inventoryVersion: 1 } }, { session, returnDocument: "after" }
    );
    if (!bus) throw new Error("Bus is not available for booking");
    const route = await Route.findOneAndUpdate(
        { _id: bus.route, isActive: { $ne: false } },
        { $inc: { inventoryVersion: 1 } }, { session, returnDocument: "after" }
    );
    if (!route) throw new Error("Route is not available for booking");
    const day = new Date(date + "T00:00:00Z").getUTCDay();
    if (!(bus.operatingDays ?? [0,1,2,3,4,5,6]).includes(day) || bus.unavailableDates?.includes(date))
        throw new Error("This trip is unavailable on the selected date");
    if (departureAt(date, bus.departureTime ?? "08:00") <= new Date())
        throw new Error("This trip has already departed");
    return bus;
}

export const resources = ["dashboard", "users", "buses", "routes", "bookings"] as const;
export const capabilities = resources.flatMap(key => key === "dashboard" ? [key + ".read"] : [key + ".read", key + ".write"]);

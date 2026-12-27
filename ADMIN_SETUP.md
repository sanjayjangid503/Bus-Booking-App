# BusGo admin panel

The admin panel is available at /admin and uses the existing BusGo login.
Its pages are /admin, /admin/buses, /admin/routes, /admin/bookings and /admin/users.

## Local setup

Use Node.js 24 (see .nvmrc). The installed Node 27 alpha was found to cause a Next.js runtime error on all pages; production and browser verification use Node 24.

1. In Backend, run npm install.
2. Configure Backend/.env with DB_URL, JWT_SECRET and optionally PORT (default 5000).
   Use a MongoDB replica set or MongoDB Atlas: bookings, seat locks and admin changes use transactions.
   Generate a long random JWT_SECRET; do not commit credentials.
3. In Frontend, run npm install.
4. Set NEXT_PUBLIC_API_URL=http://localhost:5000/api in Frontend/.env.local.
   Restart/rebuild Next.js after changing this public environment variable.
   The existing fallback points to a hosted backend, which must also be updated before it can serve the admin APIs.
5. In Backend, run npm run admin:create from an interactive terminal.
   Enter a name, a new dedicated email address and a password of at least 12 characters (at most 72 UTF-8 bytes).
   Password entry is hidden. The command does not accept credentials on the command line,
   print them, promote existing accounts, or create a default account.
6. Run npm run dev in Backend and npm run dev in Frontend in separate terminals.
7. Open http://localhost:3000/admin and sign in with the new admin account.
   Signed-in admins also have an Admin panel link in their account menu.

No admin account was automatically created by this implementation.

## Management behavior

- Every /api/admin endpoint requires a valid bearer token and a database-backed ADMIN role.
  Public registration explicitly selects name, email and password, so extra role fields are ignored.
  Frontend admin pages verify the current account through /api/auth/user before mounting their contents.
  API authorization is the security boundary; no admin data is included in static page HTML.
- Blocking applies to every protected API request, including existing tokens, and prevents login.
  Blocking does not cancel existing bookings. Admins cannot block themselves or other admin accounts.
- A bus is a recurring service with one route and departure time, matching the existing model.
  Its registration number remains unique. Times use IST (UTC+05:30).
  Arrival is calculated from departure plus the route duration, including overnight journeys.
  Weekdays and unavailable dates control new booking availability.
- Existing records receive schema defaults: USER role, unblocked account, active buses/routes,
  fare INR 850, daily operation, no excluded dates, and departure at 08:00 IST.
  Review the default schedule for legacy services before deploying.
  No destructive data migration or seed command is required.
- Search, seat prices, seat locks and checkout use the configured fare.
  Seat-lock responses return the authoritative fare. New checkout requests also send the expected
  amount and the backend rejects stale quotes. Fares cannot change while active seat holds exist.
  Completed booking amounts are never recomputed.
- Seat labels are unique, capacity must equal the number of non-empty labels, and blank layout
  positions represent aisles. The admin editor uses an underscore to enter an aisle.
- Bus identity, bus type, route, departure and layout cannot change while booking history
  (including cancelled bookings) or live holds exist. Route journey details have the same protection.
  Create a new service/route for structural changes. This preserves tickets that populate live records.
- Bus/route deactivation and excluded dates stop new bookings; existing confirmed tickets remain valid.
  Deactivation can also prevent an in-progress checkout from completing.
- Allowed booking transitions:
  PENDING -> CONFIRMED or CANCELLED; CONFIRMED -> COMPLETED or CANCELLED.
  Confirmation requires intact BOOKED reservations owned by the customer.
  Completion requires the calculated arrival time to have passed.
  Cancelled and completed bookings cannot be reopened.
  Admin cancellation releases seats in the same database transaction as the status change.
- Booking lists support customer/name/email, booking number, operator or registration search;
  travel date range and status filters; and API-level bus/user ID filters.
  User history is a paginated booking list scoped to that account.
- Boarding/dropping points are route information. This change does not add passenger pickup-point
  selection to the existing checkout flow. The existing stopes field is preserved for compatibility.

## Revenue and payments

The existing project has no payment status, transaction records or payment gateway.
The dashboard therefore reports **booking value**: the sum of totalAmount for CONFIRMED
and COMPLETED bookings, excluding PENDING and CANCELLED bookings.
Collected revenue is shown as unavailable, never inferred from booking status.
Booking details explicitly show that payment is not tracked.
Cancellation does not charge money or issue a refund.

Actual collection/refunds require a payment provider integration and a payment ledger/status model.
The booking trend uses creation dates in UTC and includes all statuses over the last 30 days.

## Main implementation files

- Backend/src/routes/admin.routes.ts: protected, paginated admin APIs and validation/error responses.
- Backend/src/services/admin.service.ts: dashboard queries and transactional management actions.
- Backend/src/services/inventory.service.ts: shared booking/schedule checks and concurrency coordination.
- Backend/src/utils/admin-validation.ts: input validation.
- Backend/src/middleware/auth.middleware.ts: database-backed role and blocking checks.
- Backend/src/scripts/create-admin.ts: interactive admin creation.
- Backend/src/models and types: compatible role, availability, fare and schedule fields.
- Backend/src/services/bus.service.ts and booking.service.ts: configured fares, availability and safe seat operations.
- Frontend/app/admin: dashboard and management pages.
- Frontend/components/admin: admin gate, forms, tables and confirmation dialogs.
- Frontend/lib/admin.ts: typed admin API helpers.
- Customer search, seat selection and checkout: configured prices and expected-amount checks.

## Verification

In Backend:
- npm test builds the backend and runs the HTTP integration suite against a temporary MongoDB replica set.
  It never uses DB_URL or your project database. The first run downloads a MongoDB binary.
- npm run test:browser runs the browser smoke test with a temporary database and test credentials.
  First build/start the frontend on port 3107:
  npm run build
  npm run start -- -p 3107
  The smoke test redirects API requests to its own local backend without changing .env.local.
  Chrome must be installed, or set PLAYWRIGHT_CHROME_PATH to a Chromium executable.
  Screenshots are saved under Backend/test-artifacts (ignored by Git).

In Frontend:
- npm run lint
- npm run build

The project currently uses bearer tokens in browser localStorage, preserving its existing auth architecture.
Production deployment needs the configured database, backend URL and a strong JWT secret.
Review package-manager security advisories for existing dependencies before publishing.

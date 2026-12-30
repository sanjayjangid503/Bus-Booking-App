# BusGo

Use Node.js 24 and a MongoDB replica set. Install dependencies in Backend and Frontend. Copy the applicable values from [.env.example](.env.example) into Backend/.env and Frontend/.env.local. Set a random JWT_SECRET, then run npm run dev in each package.

In Backend, run npm run admin:create -- --super-admin to create the first Super Admin interactively. Sign in at /super-admin/login. Review registration requests there and share approved invitation codes privately. Admins redeem invitations at /admin/register. See [ADMIN_SETUP.md](ADMIN_SETUP.md) for details.

## Source layout

- Frontend/src/app contains Next.js route entry points, layouts, guards and Redux Toolkit state. Screen implementations live under Frontend/src/screens because Next.js reserves src/pages for the Pages Router.
- Frontend/src/components is grouped by area: Admin, SuperAdmin, Client and Shared. Each area uses feature folders such as Fleet, Accounts, Bookings and Search.
- Frontend/src/features contains domain logic and state helpers. Frontend/src/shared contains API clients and utilities.
- The frontend flow runs from a Next.js route to a screen and its components. Screens and components use shared hooks or feature services for HTTP requests and Redux-backed state.
- Backend/src/routes contains public, client, Admin and Super Admin routers. Endpoint URLs are unchanged.
- Backend/src/modules contains backend domain models, controllers, validators and services. Backend/src/middleware enforces authorization and records administrative mutations.
- Backend/database/seeds contains the demo seed and interactive administrator setup. Backend/tests contains integration and browser checks.

Redux Toolkit holds customer and admin sessions, the booking draft and shared query results. Temporary form and dialog state stays local.

Operators are stored as bus names, schedules live on buses, and seat holds expire through the existing availability logic. Separate operator, trip and payment modules and a scheduled cleanup worker require additional functionality.

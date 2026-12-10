# Event ticket backend

Use Node.js 24. From this directory run `npm ci`, `npm run db:dev`, `npm run typecheck`, and `npm test`. The development database defaults to dev.db. Jest applies the migration to test.db and clears its users and bookings between auth cases.

Set JWT_SECRET in the environment or a local .env file before running `npm run dev`. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

POST /api/auth/register and POST /api/auth/login accept email and password. Successful responses contain a public user profile and a one-hour HS256 bearer token with userId, role, and a matching subject. Registration creates a USER and accepts passwords of at least eight characters and at most 72 UTF-8 bytes. Protected routes can use authenticate and then requireAdmin. Auth and authorization errors are returned as JSON.

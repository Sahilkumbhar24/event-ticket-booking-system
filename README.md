# Box Office

Box Office lets attendees search upcoming events, reserve tickets, and cancel their own reservations before an event starts. Administrators can create and edit events, add seats, and delete events that have no booking history.

The repository root contains the Express and TypeScript API, Zod validators, Prisma schema, and SQLite migrations. The React, Vite, and Tailwind CSS application lives in `frontend/`. Prices are displayed in USD and stored in integer cents. Each booking keeps its original total when an administrator changes the event price.

## Live Demo

[Live Application](https://event-ticket-booking-system-production-9d9ecd9c.up.railway.app/)

The first request may take a few seconds while the server wakes from a cold start.

## Run locally

Use Node.js 24 and npm. Run the following from the repository root in PowerShell.

**Terminal 1 — API**

```powershell
npm ci
npm run db:dev
$env:JWT_SECRET = node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npm run dev
```

Installation generates the Prisma client. The migration creates `dev.db`. The API listens on port 3000 by default. To retain sessions across restarts, store the same signing secret in a local, Git-ignored `.env` file as `JWT_SECRET=your-generated-secret`. On macOS or Linux, use `export JWT_SECRET=...` to set the environment variable.

**Terminal 2 — frontend**

```sh
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`. Vite proxies `/api` to `http://127.0.0.1:3000`. If you change the API port using `PORT`, set `API_ORIGIN` to the matching origin before starting Vite. To preview the optimized build, run `npm run build` followed by `npm run preview` inside `frontend/`, with the API running.

### Try the attendee and admin flows

1. Register a local demo account. Registration assigns the USER role. To try admin features, register a second account using `admin@example.test`.
2. For the default local development database, run this command from the repository root in a third terminal. It promotes that specific registered account and prints the number of rows updated. Expect `1`.

   ```sh
   node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync('dev.db'); console.log(db.prepare('UPDATE User SET role = ? WHERE email = ?').run('ADMIN','admin@example.test').changes); db.close()"
   ```

3. Sign out and log in as the promoted account to receive a new JWT. Open **Admin → New event**, set a future start time, a ticket price, and available seats, then save.
4. Log in as the attendee. Open **Events**, search for the event, and choose **Book**. **My bookings** shows the ticket count, price paid, booking time, and status. Cancelling an eligible booking returns its tickets to inventory.

## Screenshots

**Upcoming events** — attendees can filter by name, venue, category, date, and price.

![Upcoming events dashboard with search filters and the Spring Jazz event](docs/screenshots/events.png)

**Booking tickets** — the dialog shows the total for the selected quantity.

![Booking dialog with three Spring Jazz tickets selected](docs/screenshots/booking.png)

**My bookings** — a confirmed reservation shows its original total and cancellation control.

![Confirmed reservation with its booking timestamp and total](docs/screenshots/my-bookings.png)

[Login screen](docs/screenshots/login.png) · [Admin event management](docs/screenshots/admin.png)

## Tests and coverage

Verified against commit `2059ff6` with Node.js 24. The TypeScript check and Vite production build passed. Jest and Supertest passed **68 tests across 4 suites** with zero failures. The suites cover authentication, authorization middleware, events, and bookings. Booking regressions include concurrent requests for the last seat, simultaneous cancellation, stale admin edits, and exact price snapshots above JavaScript’s safe integer range.

| Backend statements | Branches | Functions | Lines |
| ---: | ---: | ---: | ---: |
| 89.80% | 71.01% | 89.13% | 92.76% |

Run from the repository root:

```sh
npm run typecheck
npm test
npm --prefix frontend run build
```

Jest migrates a dedicated `test.db` and resets fixtures between cases. Each run writes the HTML coverage report to `coverage/index.html` and the LCOV report to `coverage/lcov.info`. Coverage measures the backend TypeScript source. A separate Edge browser walkthrough verified registration, login, search, booking, cancellation, admin controls, and the dashboard at mobile width. The screenshots above were captured using an isolated demo database.

## My AI Usage

I used **ChatGPT Codex** throughout this assessment. I specified the stack and business rules, requested RED and GREEN phases, and asked for an edge-case review. Codex wrote the TDD test suites, implemented the backend and React frontend, hardened booking and inventory edge cases, ran the checks, and prepared the screenshots and documentation. The commits identify Codex as an AI co-author. The full, unedited Codex session history is linked in [prompts/](prompts/codex-session.md).

Using AI made it practical to turn individual rules into executable checks. One example was cancellation: a sequential test checked that a second attempt failed, while a concurrent test checked that two requests could only restore the seats once. Another was price precision: the initial implementation used BigInt for multiplication, but a regression test showed that a valid large total still produced an HTTP 500. Codex changed the SQLite adapter configuration and verified that booking history returned the exact total after a price change. Those failures shaped the implementation and illustrate why running the tests mattered throughout the workflow.

# ChopNow

**Your cravings. Your Nigerian favourites. Delivered.**

ChopNow is a food ordering and delivery marketplace for Nigeria, starting in Lagos. Customers order from local restaurants, pay with Paystack or cash on delivery, and track each order as it moves along. Restaurants, riders and administrators each get their own dashboard.

> **Status:** in development. Done: design system, database, login, the full **admin dashboard**, the public marketplace (homepage, explore, restaurants, meal pages, cart) and the **restaurant dashboard** (`/vendor`). Next: customer accounts, rider dashboard, checkout. All seeded restaurants are clearly labelled demo listings with sample prices; no reviews, ratings or orders are invented.

## Tech stack

| Layer    | Choice                                                                   |
| -------- | ------------------------------------------------------------------------ |
| App      | Next.js 16 (App Router, Cache Components), React 19, TypeScript          |
| UI       | Tailwind CSS 4, shadcn/ui (Radix), Lucide icons, Fraunces + Inter        |
| Database | PostgreSQL: Neon in production, a built-in local database in development |
| ORM      | Drizzle (schema in `src/db/schema`, SQL migrations in `drizzle/`)        |
| Login    | Better Auth: email + password, email verification, reset, roles, suspend |
| Images   | Vercel Blob (local folder in development)                                |
| Email    | Resend (printed to the terminal in development)                          |
| Payments | Paystack (Phase 7)                                                       |
| Tests    | Vitest (unit), Playwright (browser)                                      |
| Hosting  | Vercel                                                                   |

## Run it on your computer

Requirements: Node.js 20.9+ (24 LTS recommended). No Docker, no database install.

```bash
npm install
cp .env.example .env.local          # then set BETTER_AUTH_SECRET (command is in the file)
npm run db:setup                    # creates the tables and demo restaurants
npm run admin:create -- --email you@example.com --password "a-strong-password" --name "Your Name"
npm run dev                         # http://localhost:3000
```

Log in at `/login`, then open **`/admin`**.

`npm run dev` starts a small local database server (stored in `.data/`) together with the site. Verification and password-reset emails are printed in that terminal until you add a Resend key.

## Admin dashboard (`/admin`)

| Section     | What you can do                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------- |
| Overview    | Live totals: order value, platform revenue, active orders, restaurants awaiting approval, open tickets         |
| Orders      | Search and filter, view details, move status forward, cancel with a reason, assign a rider                     |
| Restaurants | Add, edit (photos, hours, zone, prep time), approve, reject, suspend, feature, delete, manage team access      |
| Menu items  | Every meal: edit, price, photo, options (protein, extras), mark unavailable, remove inappropriate listings     |
| Categories  | Create, rename, reorder, hide the homepage food categories                                                     |
| Customers   | Search accounts, suspend (signs them out everywhere), reactivate, grant or remove admin access                 |
| Riders      | Register, approve, suspend; see active deliveries                                                              |
| Payments    | Paystack transactions, totals, and recording refunds issued in Paystack                                        |
| Promotions  | Discount codes: percentage or fixed, limits, dates, per restaurant or platform-wide                            |
| Support     | Reply to customer tickets and set their status                                                                 |
| Settings    | Commission, service fee, cash on delivery, pause all ordering, site announcement, cities, zones, delivery fees |
| Audit log   | Every admin change: who, what and when                                                                         |

Security: every admin page and every admin action checks the admin role on the server. Non-admins get a "not found" page, and all changes are written to an append-only audit log.

## Put it online (Vercel + Neon)

1. Push this project to a GitHub repository.
2. At **vercel.com**, click **Add New → Project** and import the repository.
3. In the new project, open **Storage**:
   - **Create Database → Neon** (free). Vercel adds `DATABASE_URL` for you.
   - **Create → Blob** (free). Vercel adds `BLOB_READ_WRITE_TOKEN` for you.
4. In **Settings → Environment Variables**, add:
   - `BETTER_AUTH_SECRET`: a long random value (see `.env.example` for a command that makes one)
   - `NEXT_PUBLIC_SITE_URL` and `BETTER_AUTH_URL`: your site address, e.g. `https://chopnow.vercel.app`
5. **Redeploy.** Every deploy creates or updates the database tables automatically.
6. Load demo data and create your admin account against Neon: put the Neon `DATABASE_URL` in `.env.local`, then run `npm run db:seed` and `npm run admin:create -- --email … --password … --name …`. Clear `DATABASE_URL` again to go back to the local database.

## Optional services (switch on with environment variables)

Everything works without these; add the keys in Vercel → Settings → Environment Variables, then redeploy.

| Feature                                        | Variables                                                                      | Without it                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------ |
| Card, transfer and USSD payments (Paystack)    | `PAYSTACK_SECRET_KEY`; webhook URL `https://<your-site>/api/webhooks/paystack` | Cash on delivery only                |
| Emails (receipts, order updates, login emails) | `RESEND_API_KEY`, `EMAIL_FROM`                                                 | Emails are printed in the server log |
| Shared rate limiting                           | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`                           | Limits are kept per server instance  |

Other areas: riders apply on `/ride` and use `/rider` once approved; restaurants apply on `/partner`; customers open support tickets under Account → Support; admins see `/admin/reports` and record bank transfers on `/admin/payouts`.

## Scripts

| Command                                 | What it does                                                                                                            |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                           | Local database + dev server                                                                                             |
| `npm run build`                         | Production build (type-checks; runs migrations on Vercel)                                                               |
| `npm run db:setup`                      | Create tables and seed demo data                                                                                        |
| `npm run db:generate`                   | Create a new SQL migration after changing the schema                                                                    |
| `npm run admin:create`                  | Create an admin, or promote an existing account                                                                         |
| `npm test`                              | Unit tests                                                                                                              |
| `npm run test:e2e`                      | Browser tests (needs an admin: `admin@chopnow.test` / `ChangeMe-2026`, or set `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`) |
| `npm run lint` · `typecheck` · `format` | Code quality                                                                                                            |

## Project structure

```text
drizzle/            SQL migrations
scripts/            local database launcher, migrate, seed, create-admin
src/
  app/              routes: (marketing) public site, (auth) login, admin/, api/auth
  components/       ui/ (shadcn), layout/, shared/, brand/
  db/               database client and schema
  features/         admin/, auth/, orders/, cart/, location/, platform/
  lib/              auth, data access layer (dal.ts), money (kobo), storage, email, validation
tests/e2e/          Playwright tests
```

## Engineering conventions

- **Money is integer kobo** everywhere (`src/lib/money.ts`). Format only for display.
- **The server decides.** Prices, totals and permissions are always checked on the server, never trusted from the browser.
- **Every admin action** goes through `adminAction()`: admin check, input validation, friendly errors, then an audit-log entry.
- **Order status changes** follow one tested state machine (`src/features/orders/transitions.ts`).
- **No invented data.** Ratings show "New" until real reviews exist, and seeded restaurants carry a "Demo restaurant" badge.

## Windows notes

- `npm test` runs through `scripts/vitest.mjs`, which works around terminals that report a lowercase drive letter (`c:\`).
- If `npm run dev` says port 5433 is in use by something else, set `PGLITE_DIR` or stop the other program.

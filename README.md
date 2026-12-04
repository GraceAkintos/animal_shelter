<!--
Animal Shelter Website - CSC 448 Programming Assignment #2
Authors: Solomon Junnuri and Grace Akintoye
File: README.md
Explains how to run the application and test its main features.
-->

# Animal Shelter Website

**CSC 448 Programming Assignment #2 — Solomon Junnuri and Grace Akintoye**

Browse shelter animals, submit and track adoption applications, save favorites,
apply to volunteer, sign up for opportunities, and contact the shelter. Admins
manage animals, applications, opportunities, and messages through a dashboard.

The React/Vite frontend is in `client/`. The Express API and Prisma/SQLite
database are in `server/`.

## Hosted class demo

The Render demo URL will be added here after the first successful deployment.
The hosted site runs in a browser without local installation. Use the
[demo accounts](#demo-accounts) and [testing walkthrough](#suggested-testing-walkthrough)
below.

The free service may take about a minute to wake after inactivity. Wait for the
application to load before signing in. This is a disposable seeded demo: every
server startup restores the demo accounts, 12 animals, and upcoming volunteer
opportunities. New accounts, submissions, edits, sessions, and uploaded photos are
temporary. Bundled animal photos remain available after resets.

### Deploying through the Render website

Create a **Web Service** in Render and connect this GitHub repository. After the
hosting changes are merged, select the **main** branch and use:

| Setting | Value |
| --- | --- |
| Language | Node |
| Instance type | Free |
| Root directory | Leave blank (repository root) |
| Build command | See below |
| Start command | node server/scripts/start-demo.mjs |
| Health check path | /api/health |

Build command:

```bash
cd server && npm ci --include=dev && npx prisma generate && cd ../client && npm ci --include=dev && npm run build
```

Set these environment variables in Render:

| Variable | Value |
| --- | --- |
| NODE_VERSION | 24.21.0 |
| NODE_ENV | production |
| DATABASE_URL | file:/tmp/animal-shelter-demo/demo.db |
| SESSION_SECRET | A random value generated with openssl rand -hex 32 |

Deploy, open the assigned HTTPS URL, and check the demo logins, animal photos,
page refreshes, and main workflows. Add the verified URL to this README, the final
report, and the submission.

The demo start script applies migrations and seeds a dedicated temporary database
before Express serves both the frontend and API. Normal local development
continues to use the setup below and its separate database.

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router 7, and Axios.
- **Backend:** Node.js and Express 5.
- **Database:** SQLite with Prisma 6 for database queries and migrations.
- **Login:** express-session for sessions and bcrypt for password hashing.
- **Validation:** Zod 4.

### Database and demo data

SQLite stores real, persistent data in `server/prisma/dev.db`, so no separate
database server such as MySQL or PostgreSQL needs to be installed. Prisma handles
database access and migrations, which create the tables. The seed script,
`server/prisma/seed.js`, then inserts starter accounts, animals, applications,
and other demo records for testing. Seeding is simply adding initial data;
server-based databases can be seeded too. Changes made through the website are
saved in SQLite and remain until the data is changed or the database is reset.

## Run locally

Requirements: Node.js 22.12 or later (tested with Node.js 24), npm, and Git.

### 1. Download and set up the server

```bash
git clone https://github.com/GraceAkintos/animal_shelter.git
cd animal_shelter/server
npm install
```

Create `server/.env` with:

```dotenv
DATABASE_URL="file:./dev.db"
SESSION_SECRET="replace-with-a-random-secret"
```

Generate a secret with `openssl rand -hex 32` and paste the result into
`SESSION_SECRET`. Keep this file local.

From `server/`, initialize the database and start the API:

```bash
npx prisma migrate reset --force
npm run dev
```

The reset command deletes existing local database data and loads the demo data:
12 animals, 7 users, and 5 upcoming volunteer opportunities.
Leave this terminal running. The API runs at `http://localhost:3000`.

### 2. Start the frontend

In a second terminal, from the repository root:

```bash
cd client
npm install
npm run dev
```

Open the URL printed by Vite, normally **http://localhost:5173**.
Both the frontend and API must remain running.

## Demo accounts

All three accounts use the password **`Demo123!`**.

| Account | Email | Use |
| --- | --- | --- |
| Admin | `admin@demo.com` | Dashboard and all management pages |
| User | `user@demo.com` | Favorites, profile, adoption tracking, and volunteer application |
| Approved volunteer | `volunteer@demo.com` | Volunteer opportunity signup and cancellation |

The approved volunteer is a regular user with an approved volunteer application.
The login page has buttons that fill in these demo credentials.
Log out before switching accounts, or use separate browser sessions.

## Suggested testing walkthrough

1. **Browse as a visitor.** Open Adopt, search by name or breed, and try the type,
   age, size, and gender filters. Open an animal profile to see its photo,
   adoption status, vaccinations, and care information.
2. **Test user features.** Log in as User. Save or remove a favorite, visit
   Profile to edit account details, and apply for an available animal such as
   Max. Open My Applications to check the submitted application.
3. **Review an adoption.** Log in as Admin and open Admin Dashboard →
   Adoption applications. View the applicant's answers and approve or reject
   with an optional note. Log back in as the applicant to see the decision.
   Approval marks the animal adopted and rejects competing pending applications.
4. **Manage animals.** From the dashboard, open Manage animals to add, edit,
   upload a photo, manage vaccinations, or remove an animal. Use a temporary
   animal to test removal. To approve a specific applicant, use Adoption
   applications; manually marking an animal adopted rejects its pending applications.
5. **Test volunteering.** As User, open Volunteer and submit an application.
   As Admin, use Volunteer management → Applications to review it. An approved
   volunteer can sign up or cancel on the public Volunteer page. Under the
   admin Opportunities tab, create an opportunity, inspect signups, and delete it.
   Try one slot to check that a second volunteer sees Full.
6. **Test contact messages.** Submit the public Contact form, or use Ask about
   this animal from a profile to prefill an animal question. As Admin, open
   Contact messages, filter unread messages, and mark messages read or unread.
7. **Check access and layout.** Logged-out visitors should be asked to log in
   before opening protected pages. A regular user opening `/admin` should see
   Access denied. Try the pages at a phone-sized browser width and use Tab to
   navigate links and form controls.

Account password changes can be tested under Profile using the current password
and matching new passwords. A newly registered test account keeps the demo
credentials unchanged.

## Quick checks

The requested requirements-mapped cases and expected results are in
[TEST_CASES.md](TEST_CASES.md). To run the automated API suite, from the repository
root:

```bash
cd server
npm test
```

Tests start their own API and use a temporary database and upload folder, leaving
normal demo data untouched. Browser/layout/keyboard checks are listed separately
in the test-case document.

With the API running:

```bash
curl http://localhost:3000/api/health
```

Expect `"status":"ok"` and `"database":"connected"`. Immediately after a reset,
the counts should be `"animals":12` and `"users":7`.

From `client/`, check the production build:

```bash
npm run build
```

## Reset the demo

Stop the API with Ctrl+C. From `server/`, run:

```bash
npx prisma migrate reset --force
npm run dev
```

This removes test accounts and database changes and restores the seeded records.
Always restart the API after a Prisma migration command, then refresh the browser
and log in again. A normal server restart preserves database records but clears
the in-memory login sessions.

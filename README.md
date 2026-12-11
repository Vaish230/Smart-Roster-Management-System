# Smart Roster Management System

Constraint-aware monthly rosters for a multi-brand operations team. React + TypeScript (Vite) front end, Node + Express 5 back end, PostgreSQL via Prisma. Built for the Datastraw assessment.

## Architecture (MVC)

```
smart-roster-system/
├── backend/                     # Node + Express API
│   ├── prisma/                  # schema.prisma, seed.ts, seed-data.ts
│   └── src/
│       ├── config/              # env, Prisma client
│       ├── models/              # M: data access (one file per entity + engine input loader)
│       ├── controllers/         # C: validate request, call model/service, shape response
│       ├── routes/              # URL to controller wiring
│       ├── services/            # business flows: impact analysis, publish, suggestions
│       ├── scheduling/          # pure engine: generate, validate, diff, suggest (+ tests)
│       ├── validators/          # Zod schemas
│       ├── middlewares/         # error handling
│       ├── app.ts / server.ts
├── frontend/                    # V: React + TypeScript
│   └── src/
│       ├── api/                 # fetch client and data loader
│       ├── hooks/               # useWorkspace: state, change and impact flow
│       ├── components/          # Sidebar, Grid, ConflictCard, ActivityPanel
│       ├── pages/               # Dashboard, RosterPage, ConflictBoard, Availability, Setup
│       ├── utils/ types/ styles/
└── docker-compose.yml           # local PostgreSQL
```
Request flow: `route -> controller (Zod validation) -> service (impact analysis) -> model (Prisma) / scheduling engine`. The engine has no I/O, so it is unit-tested on its own.

## Run locally
```bash
docker compose up -d                      # PostgreSQL (or use any Postgres / Neon)
cp backend/.env.example backend/.env      # set DATABASE_URL
npm run install:all
npm run db:migrate -- --name init
npm run db:seed                           # 32 employees, 5 pods, 25 brands (20 single, 5 multi)
npm run dev:api                           # http://localhost:4000
npm run dev:web                           # http://localhost:5173 (proxies /api)
npm test                                  # engine unit tests
```

## Deploy
Option 1, one service: Postgres on Neon; Render/Railway web service with root directory `backend`. Build `npm install && npm --prefix ../frontend install && npm --prefix ../frontend run build && npx prisma generate && npx prisma migrate deploy`, start `npm start`. Express serves `frontend/dist`. Then run `npm run db:seed` once against the production `DATABASE_URL`.
Option 2, split: API on Render, UI on Netlify/Vercel with `VITE_API_URL` set to the API URL and `CORS_ORIGIN` set to the UI URL on the API.
Env vars: `DATABASE_URL`, `PORT`, `CORS_ORIGIN` (backend); `VITE_API_URL` (frontend, optional).

## API
CRUD on `/api/{employees,pods,brands,processes,brand-processes,day-rules,assignments,unavailability,holidays}`. Mutations accept `?month=YYYY-MM` and return `{result, impact:{created, resolved, reverted}}`.
`GET /api/rosters/:month`, `PUT /api/rosters/:month/overrides`, `GET /api/rosters/:month/suggestions?bp=&date=`, `POST /api/rosters/:month/publish` (409 while mandatory conflicts remain), `GET /api/audit`.

## Assumptions
Coverage is headcount-based; there are no shifts or hours, so overlapping shifts cannot occur. Rule precedence: weekday override, then holiday policy, then default minimum. Weeks run Monday to Sunday; each full week (5+ days) gets one flexible off. Pending leave never blocks. Only approved leave and comp-offs do. The roster is computed on demand, so it cannot go stale; publishing stores a conflict snapshot.

## Reasoning
1. **Modelling.** Pod to Employee; Brand x Process becomes `BrandProcess`, the unit of coverage with its own policy, minimum and weekday rules. `Assignment` links employees to a BrandProcess (optionally date-ranged), which covers single, shared and cross-brand work.
2. **Generation and checking.** Apply fixed offs and approved leave, place flexible offs where coverage loss is lowest (scarcest employees first, preference as tie-break), derive daily status, then count unique working employees per BrandProcess per day against the minimum. Same input, same output.
3. **Single vs multi.** No special case. A single-resource brand is a brand whose BrandProcesses all share one assignee, so any absence of that person is a gap. Multi-employee brands are absorbed when another assignee is working.
4. **Sole resource unavailable.** Every open BrandProcess of that brand gets a COVERAGE_GAP for that day. Nobody is silently substituted. The API returns the impact and up to three cover candidates (same pod first) for the manager to confirm as a dated assignment.
5. **Conflicts.** Mandatory (gaps, understaffing, leave overrides) block publishing; soft ones (preferences, pending leave, fixed-off overrides) warn. Unresolvable conflicts stay visible in the draft.
6. **Automated vs human.** Automated: calendar, off placement, validation, impact diff, candidate search. Human: approving leave, accepting cover, overriding fixed offs, publishing.
7. **Doubling.** Index assignments and unavailability by date, cache results per month, regenerate only affected weeks/brands, move generation to a job queue, and swap the greedy off placement for a CP-SAT/ILP solver for fairness.
8. **One more week.** Authentication and roles, pod-lead approval workflow, the React front end on this API, CSV export, and integration tests against a test database.

## Not included
No authentication; no API integration tests (engine unit tests only); no Tailwind (plain CSS).

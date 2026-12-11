# Smart Roster Management System

A constraint-aware monthly roster management application for multi-brand customer experience and operations teams.

Built for the **Datastraw Technologies – Smart Roster Management System assessment**.

> **Important:** This README describes the implementation present in this repository. It does not claim shift-level scheduling, hour-capacity enforcement, authentication, or persisted daily roster entries; those are not implemented in the current codebase.

---

## Contents

- [Overview](#overview)
- [Implemented features](#implemented-features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Data model](#data-model)
- [Scheduling engine](#scheduling-engine)
- [Constraint and conflict handling](#constraint-and-conflict-handling)
- [Handling post-generation changes](#handling-post-generation-changes)
- [Sample dataset](#sample-dataset)
- [Application views](#application-views)
- [API overview](#api-overview)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [Tests](#tests)
- [Known limitations and assumptions](#known-limitations-and-assumptions)
- [Assessment reasoning](#assessment-reasoning)
- [Deployment and submission checklist](#deployment-and-submission-checklist)

---

## Overview

The application helps an operations manager configure employees, pods, brands, processes, employee assignments and availability, then generate and inspect a monthly roster.

The scheduling problem is modelled around **BrandProcess**: one particular process operated for one particular brand. Each BrandProcess has its own operating policy, minimum staffing requirement and optional weekday overrides.

The system distinguishes between:

- A brand-process operating calendar: when a client process needs coverage.
- An employee's availability: when an employee can work.
- An employee assignment: which brand-processes the employee is qualified/assigned to support.

The roster is computed from the current database configuration. The manager can inspect coverage, apply dated work/off overrides, review conflicts, request cover suggestions and publish only when mandatory errors have been resolved.

## Implemented features

### Organization and resource configuration

- Employee, pod, brand, process and brand-process records.
- Pod lead relationship.
- Employee-to-brand-process assignments, including optional start and end dates.
- Assignment creation, update and removal through REST endpoints.
- Employee activation/deactivation.
- Fixed and flexible employee weekly-off configuration.
- Brand-process operating policy and default minimum staffing.
- Weekday-specific open/closed and minimum-staff overrides through the API.

### Availability and calendars

- Approved and pending leave records.
- Approved and pending comp-off records.
- Other unavailability type supported by the data model/API.
- Public holiday records.
- Approved leave and comp-off block allocation.
- Pending unavailability does not block allocation; it produces a warning.

### Monthly roster and validation

- Month selection.
- Deterministic monthly roster generation from current database records.
- Daily employee statuses: working, weekly off, leave, comp-off, public holiday and no demand.
- Brand-process daily coverage counts.
- Mandatory coverage-gap and insufficient-staff conflicts.
- Warnings for pending leave, manager overrides of fixed weekly offs and unmet flexible-off preferences.
- Manual work/off overrides with revalidation.
- Publish blocked while mandatory errors remain.
- Published roster reverts to draft when a tracked configuration change affects it.
- Audit log for tracked mutations.
- Up to three potential cover candidates for a coverage conflict; the manager must confirm a candidate.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | CSS (custom properties and responsive layout) |
| Backend | Node.js, Express 5, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Request validation | Zod |
| Backend development runner | `tsx` |
| Testing | Node test runner through `tsx` |
| Local database | Docker Compose |

The assessment allows any suitable stack. The implementation uses a relational database because employees, pods, brands, processes, assignments, availability and roster configuration have explicit relationships.

## Architecture

```text
React + TypeScript frontend
          |
          | HTTP / JSON
          v
Express API
          |
          +-- CRUD controllers and Zod validation
          |
          +-- Roster service
          |      |
          |      +-- Load current scheduling inputs
          |      +-- Run pure scheduling engine
          |      +-- Publish validation
          |      +-- Request cover suggestions
          |
          +-- Impact service
          |      |
          |      +-- Generate before-change result
          |      +-- Apply database mutation
          |      +-- Generate after-change result
          |      +-- Compare mandatory conflicts
          |
          v
Prisma data-access layer
          |
          v
PostgreSQL
```

The scheduling engine is deliberately separated from Express and Prisma. It receives a typed input object and returns a roster result containing daily statuses, coverage and conflicts. It performs no database or network I/O, which makes it easier to test independently.

### Repository structure

```text
smart-roster-system/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── seed-data.ts
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middlewares/
│       ├── models/
│       ├── routes/
│       ├── scheduling/
│       │   ├── engine.ts
│       │   └── engine.test.ts
│       ├── services/
│       ├── validators/
│       ├── app.ts
│       └── server.ts
├── frontend/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── hooks/
│       ├── pages/
│       ├── types/
│       ├── utils/
│       └── styles/
├── docker-compose.yml
├── package.json
└── README.md
```

## Data model

The main relationships are:

```text
Pod 1 -------- * Employee
Pod 1 -------- 0..1 Pod Lead (Employee)

Brand 1 ------ * BrandProcess * ------ 1 Process
Employee * --- * BrandProcess
                 through Assignment

Employee 1 --- * Unavailability
Employee 1 --- * RosterOverride

BrandProcess 1 --- * DayRule

Roster 1 ------ * AuditLog (audit records are currently global;
                    the Roster model stores month/status/snapshot)
```

### Important entities

| Entity | Purpose |
|---|---|
| `Employee` | Employee identity, pod membership, active state and weekly-off configuration |
| `Pod` | Operational pod and its optional lead employee |
| `Brand` | Client brand |
| `Process` | Reusable operational process such as CS, ACC, Retention or NDR |
| `BrandProcess` | One process operated for one brand; owns the operating policy and minimum staffing |
| `Assignment` | Connects an employee to a BrandProcess, optionally for a date range |
| `DayRule` | Weekday-specific operating and minimum-staff override |
| `Unavailability` | Leave, comp-off or other unavailability with approval status |
| `PublicHoliday` | Organization-level holiday date and name |
| `RosterOverride` | Manager's dated WORK/OFF override for an employee |
| `Roster` | Month-level publication status and publish-time conflict snapshot |
| `AuditLog` | Records tracked changes and publication actions |

### Why `BrandProcess`?

A brand can run several processes, and those processes may have different operating calendars and staffing requirements. Modelling the combination separately allows, for example, Customer Support to operate every day while NDR is closed on Sundays and public holidays.

Assignments attach to `BrandProcess`, not directly to `Brand`. This supports single-resource brands, multiple employees on separate processes, shared process coverage and employees working across brands.

## Scheduling engine

The engine is implemented in `backend/src/scheduling/engine.ts`.

### Input

The database input loader gathers:

- Active employees and their weekly-off configuration.
- Active brands and brand-process combinations.
- Brand-process operating policies and weekday rules.
- Employee assignments and assignment date ranges.
- Approved and pending unavailability.
- Public holidays.
- Dated roster overrides.

### Generation flow

1. **Build the month calendar.** Generate every date in the selected `YYYY-MM`.
2. **Resolve process operating rules.** Determine whether each BrandProcess is open and its minimum staffing requirement for each date.
3. **Identify applicable employee assignments.** Consider active employees and assignment date ranges.
4. **Apply unavailability.** Approved leave and comp-off block an employee; pending records remain schedulable but generate warnings.
5. **Place flexible weekly offs.** Process flexible-off employees in a deterministic order. For each full Monday-to-Sunday week represented by at least five dates in the selected month, choose the day with the lowest estimated coverage impact; the preferred weekday is used as a tie-breaker.
6. **Apply manual overrides.** Dated WORK/OFF overrides are included in the employee status calculation.
7. **Derive daily employee status.** Determine whether each employee is working, on weekly off, on leave, on comp-off, on a public holiday or has no demand.
8. **Calculate coverage.** Compare the number of working assigned employees with the minimum staffing requirement for every open BrandProcess/date.
9. **Return conflicts.** Produce mandatory errors and non-blocking warnings for the UI and publish check.

The engine is deterministic: the same input produces the same result.

### Operating policy precedence

The engine applies this precedence:

1. A weekday-specific `DayRule` override, when configured.
2. Otherwise the BrandProcess holiday policy.
3. The BrandProcess default `minStaff`.

Supported policies:

- `ALL_DAYS`: includes Sundays and public holidays.
- `EXCL_HOLIDAYS`: operates every day except public holidays.
- `EXCL_SUNDAYS_HOLIDAYS`: excludes Sundays and public holidays.

A weekday rule can explicitly open or close a process and can override its minimum staffing value.

## Constraint and conflict handling

### Mandatory errors

These currently block publication:

- `COVERAGE_GAP`: an open process has no working assigned employee when coverage is required.
- `INSUFFICIENT_STAFF`: an open process has some working assigned employees, but fewer than the configured minimum.
- `LEAVE_CONFLICT`: a manager's WORK override schedules an employee during approved leave or comp-off.

### Warnings

These do not independently block publication:

- `PENDING_LEAVE`: an employee is rostered while an unavailability request is pending.
- `WEEKLY_OFF_CONFLICT`: a manager explicitly overrides a fixed weekly off with WORK.
- `PREFERENCE_VIOLATION`: a flexible weekly off is placed on a different weekday from the employee's preferred day to reduce coverage impact.

A draft can contain conflicts so that a manager can inspect and resolve them. The publish endpoint recalculates the roster and returns HTTP `409` while mandatory errors remain.

## Handling post-generation changes

Mutating CRUD endpoints accept an optional `?month=YYYY-MM` query parameter. The impact service:

1. Generates the roster result before the mutation.
2. Applies the requested database change.
3. Loads the updated inputs and generates the roster again.
4. Compares mandatory conflicts.
5. Returns newly created conflicts and the number of resolved conflicts.
6. If the month was published, changes its status back to `DRAFT` so it must be reviewed and published again.

For a sole-resource BrandProcess, making its only assigned employee unavailable produces a coverage gap. The conflict board can request cover suggestions. Suggestions are only recommendations: a manager confirms a candidate, which creates a date-ranged cover assignment, after which the roster is recalculated.

## Sample dataset

The seed script creates fictional sample data:

- 32 employees.
- 5 pods.
- 25 brands.
- 4 processes: CS, ACC, Retention and NDR.
- Multiple BrandProcess records and employee assignments.
- Fixed and flexible weekly-off configurations.
- Approved and pending leave/comp-off examples.
- Public holidays.
- Different operating policies and weekday rules.

**Staffing distribution note:** the current seed data results in 19 single-resource brands and 6 multi-employee brands. This is 76% / 24%, close to the assessment's approximate 80% / 20% target. The data also includes shared-process assignments and employees assigned across brands.

The seed data is fictional and is intended to demonstrate different scheduling cases, not to represent a real company's workforce.

## Application views

- **Dashboard:** selected month, employee/pod/brand counts, conflict counts and coverage health.
- **All rosters:** company-wide, pod-wise, brand-wise, process-wise and employee-wise views.
- **Conflict board:** coverage gaps, other errors and warnings.
- **Availability:** create and review leave/comp-off records and add public holidays.
- **Setup:** create employees, change employee pod/weekly-off configuration, configure brand-process policy and default minimum staffing, and add/remove employee assignments.

Weekday-specific `DayRule` records and some organization entities are available through the API; the current UI does not expose every CRUD operation as a form.

## API overview

All endpoints are prefixed with `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/employees` | List/create employees |
| PUT/DELETE | `/employees/:id` | Update/delete employee |
| GET/POST | `/pods` | List/create pods |
| PUT/DELETE | `/pods/:id` | Update/delete pod |
| GET/POST | `/brands` | List/create brands |
| PUT/DELETE | `/brands/:id` | Update/delete brand |
| GET/POST | `/processes` | List/create processes |
| PUT/DELETE | `/processes/:id` | Update/delete process |
| GET/POST | `/brand-processes` | List/create brand-process combinations |
| PUT/DELETE | `/brand-processes/:id` | Update/delete brand-process |
| GET/POST | `/day-rules` | List/create weekday rules |
| PUT/DELETE | `/day-rules/:id` | Update/delete weekday rule |
| GET/POST | `/assignments` | List/create employee assignments |
| PUT/DELETE | `/assignments/:id` | Update/delete assignment |
| GET/POST | `/unavailability` | List/create unavailability |
| PUT/DELETE | `/unavailability/:id` | Update/delete unavailability |
| GET/POST | `/holidays` | List/create public holidays |
| PUT/DELETE | `/holidays/:id` | Update/delete public holiday |
| GET | `/rosters/:month` | Generate and return the selected month's roster |
| PUT | `/rosters/:month/overrides` | Add/update/remove a dated employee WORK/OFF override |
| GET | `/rosters/:month/suggestions?bp={id}&date={YYYY-MM-DD}` | Suggest potential cover employees |
| POST | `/rosters/:month/publish` | Publish if mandatory errors are clear |
| GET | `/audit` | Retrieve recent audit entries |
| GET | `/health` | Health check |

CRUD mutations accept `?month=YYYY-MM` to calculate the impact for that month. If omitted, the backend defaults to the current month.

## Run locally

### Prerequisites

- Node.js (20 or later recommended).
- npm.
- Docker Desktop (for the included local PostgreSQL service), or another PostgreSQL database.

### 1. Start PostgreSQL

From the repository root:

```bash
docker compose up -d
```

The included Docker Compose configuration creates a PostgreSQL database named `roster` on port `5432`.

### 2. Install dependencies

```bash
npm run install:all
```

### 3. Configure the backend

```bash
cp backend/.env.example backend/.env
```

The default local `DATABASE_URL` in the example file is configured for the included Docker Compose database. Update it if you use another PostgreSQL instance.

### 4. Create the database schema

From the repository root:

```bash
cd backend
npx prisma migrate dev --name init
cd ..
```

This creates the initial migration in `backend/prisma/migrations`. **Commit the generated migration directory to GitHub.** A production deployment using `prisma migrate deploy` requires committed migration files.

### 5. Seed sample data

```bash
npm run db:seed
```

The seed script skips seeding if employees already exist. To reset the local database and reseed from scratch, run:

```bash
cd backend
npx prisma migrate reset
cd ..
```

Only use reset on a disposable development database; it deletes its data.

### 6. Start the backend and frontend

Open two terminals at the repository root.

Terminal 1:

```bash
npm run dev:api
```

The API runs at `http://localhost:4000`.

Terminal 2:

```bash
npm run dev:web
```

The frontend runs at `http://localhost:5173` and proxies `/api` requests to the backend.

## Environment variables

### Backend — `backend/.env`

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/roster` |
| `PORT` | Express server port | `4000` |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |

### Frontend — `frontend/.env`

| Variable | Description |
|---|---|
| `VITE_API_URL` | Optional API origin. Leave empty for the Vite proxy or same-origin deployment; otherwise set the deployed API origin without `/api`. |

Do not commit `.env` files or production credentials. The repository includes `.env.example` files.

## Tests

Run the scheduling-engine unit tests:

```bash
npm test
```

The current test suite covers:

- Fixed Sunday off against a 365-day process.
- Pending leave warning behaviour.
- Insufficient staffing.
- A process closed on Sundays.
- A sole-resource employee's approved leave creating a new coverage gap.

Run the backend TypeScript check:

```bash
npm --prefix backend run typecheck
```

Build the frontend and generate the Prisma client:

```bash
npm run build
```

The current repository contains engine unit tests; it does not yet contain API integration tests or end-to-end browser tests.

## Known limitations and assumptions

The following are important boundaries of the current implementation:

1. **Headcount-based coverage:** coverage is calculated by the number of working assigned employees. Shift start/end times, overlapping shift detection and daily/weekly hour-capacity limits are not modelled.
2. **Multi-process allocation:** an employee can be assigned to multiple BrandProcesses, and the engine can count that employee for each open assigned process on a date. There is no workload or time-block allocation proving that those responsibilities can be performed simultaneously. This should be extended with shift/workload allocation before using the system for real workforce operations.
3. **Flexible weekly offs:** the engine places one flexible off in each full week represented by at least five dates in the selected month. Partial weeks at the beginning or end of a month are not guaranteed a flexible off by the current algorithm.
4. **Holiday scope:** public holidays are currently global. Brand-specific or region-specific holiday applicability is not modelled.
5. **Roster persistence:** daily roster entries are computed on demand. The `Roster` table stores month status and a publish-time conflict snapshot, not a complete immutable copy of every employee/day allocation.
6. **Authentication and roles:** the current application has no login or role-based access control. The API should not be exposed to an untrusted production audience without access control.
7. **Configuration UI coverage:** the API supports CRUD for pods, processes, holidays and weekday rules, but the current frontend does not expose a complete management form for every entity or every weekday rule.
8. **Validation scope:** the current engine validates coverage and the conflict types listed above. It does not implement a general-purpose constraint solver or every possible scheduling rule.
9. **Migration files:** the initial Prisma migration must be generated and committed before a fresh production deployment can use `prisma migrate deploy`.
10. **Testing scope:** only scheduling-engine unit tests are included; API integration, database migration and UI workflow tests remain future work.

These limitations are documented deliberately so that the implementation's behaviour is clear and its next engineering steps are actionable.

---

## Assessment reasoning

### 1. How did you model employees, brands, processes, pods and their relationships?

Employees belong to pods, and a pod can have an employee designated as its lead. Brands and processes are separate reusable entities. `BrandProcess` represents a process operated for a specific brand and stores its operating policy and staffing requirement. `Assignment` joins employees to BrandProcesses, optionally with a start and end date. This many-to-many relationship supports one employee handling several processes, several employees sharing one process, and employees working across brands.

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?

The API loads the selected month's employees, assignments, operating rules, unavailability, holidays and overrides into a typed input object. A pure deterministic engine builds the calendar, evaluates each BrandProcess operating policy, applies approved unavailability and weekly offs, derives employee daily statuses and calculates coverage for each open BrandProcess/date. It returns conflicts when actual working headcount is below the configured minimum. The publish endpoint recalculates the result and blocks publication while mandatory errors remain.

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?

There is no separate scheduling code path. The number of employees assigned to each BrandProcess determines the available resource pool. A single-resource BrandProcess will show a coverage gap if its only assigned employee is unavailable. A shared process can meet its minimum when enough of its assigned employees are working. The same assignment model also supports separate processes within a multi-employee brand.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?

Approved leave or comp-off blocks that employee from being considered working. Each open BrandProcess assigned to that employee is then checked against its minimum staffing requirement. If no other assigned employee is available, the engine returns a coverage gap for that process and date. The conflict board can request cover suggestions; a manager must confirm a suggested employee before a dated cover assignment is created.

### 5. How does your system handle conflicting requirements or insufficient staffing?

The engine returns explicit conflicts rather than silently treating an understaffed process as valid. `COVERAGE_GAP`, `INSUFFICIENT_STAFF` and approved-leave WORK overrides are mandatory errors and block publishing. Pending leave, fixed-off overrides and unmet flexible-off preferences are warnings. If there are not enough eligible assigned employees, the system leaves the conflict visible for the operations manager.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?

The system automates calendar generation, operating-policy evaluation, flexible-off placement, daily status calculation, coverage validation, conflict generation and before/after impact comparison. A manager controls employee and brand configuration, approval of leave, confirmation of cover suggestions, manual overrides and publication. These decisions remain under human control because they may require business context and authorization beyond what the scheduling data can determine.

### 7. If the company doubled its team and brand count, what would you change about your solution?

I would add indexes for the high-volume assignment and unavailability lookups, scope input loading to the selected month and relevant active records, and profile the generation path with a larger dataset. I would consider caching immutable configuration, moving large roster-generation requests to a background job, and introducing a formal optimization solver if workload balancing and complex constraints become necessary. I would also add database-backed integration tests and role-based access control before expanding production usage.

### 8. If you had one additional week to work on this, what would you improve first?

I would first implement shift/workload allocation with configurable working-hour limits and overlap validation. The current engine is headcount-based, so it cannot prove that an employee assigned to multiple processes has enough time to perform all responsibilities. After that, I would add authentication and roles, complete the configuration UI for weekday rules and organization entities, persist immutable published roster entries, and add API integration tests.

---

## Deployment and submission checklist

Before submitting the assessment, complete and verify the following:

- [ ] Deploy the application and test the public URL in a private/incognito browser.
- [ ] Configure production `DATABASE_URL`, `PORT`, `CORS_ORIGIN` and frontend API URL.
- [ ] Generate and commit `backend/prisma/migrations` before running production migrations.
- [ ] Seed realistic sample data in the deployed database.
- [ ] Run the scheduling-engine tests and backend typecheck.
- [ ] Verify the sole-resource unavailability scenario in the deployed application.
- [ ] Verify a multi-employee shared-process coverage scenario.
- [ ] Record a 3–5 minute demo showing roster generation, different brand schedules, conflict detection and a post-generation change.
- [ ] Add the deployed application URL to the submission email.
- [ ] Add the GitHub repository URL.
- [ ] Add an accessible LinkedIn profile URL.
- [ ] Include a 2–3 sentence approach note in the submission email.

**Application:** `ADD_DEPLOYED_APPLICATION_URL`  
**GitHub:** `ADD_GITHUB_REPOSITORY_URL`  
**LinkedIn:** `ADD_LINKEDIN_PROFILE_URL`

## License

Add a license if you intend to distribute or reuse this project publicly.

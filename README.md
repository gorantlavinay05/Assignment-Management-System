# Joineazy – Student, Group, Course & Assignment Management System

A full-stack institutional web application for managing courses, student enrollments, student groups, assignment distribution, two-step submission confirmations, group leader acknowledgments, and completion analytics. Built with React 19, Tailwind CSS v4, Node.js, Express, PostgreSQL 16, and Docker Compose.

- **Live Application (Vercel — Round 1 Deployment):** https://joineazy-frontend-one.vercel.app
- **Backend API Health (Render — Round 1 Deployment):** https://joineazy-backend-jgn5.onrender.com/api/health
- **GitHub Repository:** https://github.com/gorantlavinay05/Assignment-Management-System

> [!NOTE]
> The live Vercel and Render URLs currently host the Round 1 deployment. Round 2 features (courses, enrollments, group acknowledgments, Charcoal + Silver + Violet micro-interactions) and database migrations `007`–`010` are verified locally and have **not** been deployed or applied to the production Neon database yet.

---

## Problem Statement & Objectives

Educational institutions often coordinate group assignments across scattered spreadsheets, chat messages, and shared drives, making it difficult to verify who has submitted, track group-level progress, or avoid duplicate counting when students belong to multiple teams.

**Joineazy solves this by providing:**
- **Role-Separated Portals:** Dedicated workflows for **Admins / Professors** (`admin` role) and **Students** (`student` role) protected by `HttpOnly` JWT cookies and server-side RBAC.
- **Course Management & Enrollments (Round 2):** Professors/Admins create courses, enroll students by email or `student_code`, scope assignments to courses, and monitor per-course analytics; students view enrolled courses and course-specific assignments.
- **Self-Service Student Groups:** Students create groups, automatically become leaders, and invite registered teammates by email or institutional Student ID (`student_code`).
- **Targeted Assignments & Validated Drive Links:** Admins publish global or course-scoped assignments to all students or selected groups with HTTPS-only Google Drive, Google Docs, OneDrive, or SharePoint resource links.
- **Two-Step Confirmation & Group Leader Acknowledgment:** Students confirm individual submissions in two explicit steps (`pending_confirm` → `confirmed`) with server-computed timeliness, while group assignments support leader-only group submission acknowledgment reflected across all group members.
- **Accurate Deduplicated Analytics:** Overview, course, assignment, group, and student completion metrics computed with SQL `UNION` CTEs so multi-group students are never double-counted.

---

## Table of Contents

- [Problem Statement & Objectives](#problem-statement--objectives)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [PostgreSQL Database Schema & ER Diagram](#postgresql-database-schema--er-diagram)
- [Authentication & Security Architecture](#authentication--security-architecture)
- [Core Workflows](#core-workflows)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Getting Started (Docker Compose)](#getting-started-docker-compose)
- [Local Development Setup (Without Docker)](#local-development-setup-without-docker)
- [Production Deployment (Vercel + Render + Neon)](#production-deployment-vercel--render--neon)
- [Testing & Verification](#testing--verification)
- [Technical Decisions & Trade-Offs](#technical-decisions--trade-offs)

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Lucide React |
| **Backend** | Node.js 24 (ESM), Express 4, `pg`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `express-rate-limit` |
| **Database** | PostgreSQL 16 (`postgres:16-alpine`) with custom SQL migrations & `schema_migrations` tracking |
| **Reverse Proxy** | Nginx (`nginx:alpine`) serving built SPA & proxying `/api/*` in Docker |
| **Containerization** | Docker & Docker Compose |

---

## System Architecture

```mermaid
flowchart LR
    Browser["Browser (React 19 + Vite / Tailwind v4)"] -->|"HTTP :5173 (Cookie: joineazy_token)"| Nginx["Nginx Container (:80)"]
    Nginx -->|"Static SPA (/)"| Browser
    Nginx -->|"Proxy (/api/*)"| Backend["Express API (:5000)"]
    Backend -->|"pg Pool (Parameterized SQL)"| Postgres["PostgreSQL 16 (:5432 / host :5433)"]
    Postgres -->|"Named Volume"| Volume["postgres_data"]
```

- **Frontend (`frontend/`)**: Modular React SPA using a **Charcoal + Silver + Violet** design system (`80%` Charcoal `#06070B` / `#111319` / `#171923`, `15%` Silver `#C9CDD5`, `5%` Violet `#8B5CF6`) with Light/Dark mode toggle (`role="switch"`), `prefers-reduced-motion` support, role-protected routes (`ProtectedRoute`, `RoleRoute`), `Ctrl+K` / `Cmd+K` Command Palette, premium micro-interactions (`ProgressRing`, `ProgressBar`, `SearchInput`, `AnimatedNumber`, `FloatingQuickActions`, silver-glass `ToastContext`, loading-to-success `Button` states), and a shared `fetch` client (`credentials: 'include'`).
- **Backend (`backend/`)**: Layered Express architecture (`routes` → `controllers` → `validators` / `services` → `pg` pool) with `dotenv` environment validation, transactional database operations, and graceful `SIGINT`/`SIGTERM` shutdown.

---

## Project Structure

```text
Joineazy-Assignment-Management/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js (startup validation), db.js (pg Pool + health check)
│   │   ├── controllers/     # health, auth, course, group, assignment, submission, analytics
│   │   ├── db/              # migrate.js (migration runner), seedAdmin.js (CLI admin provisioning)
│   │   ├── middleware/      # authMiddleware.js, rateLimiter.js, errorHandler.js
│   │   ├── routes/          # healthRoutes, authRoutes, courseRoutes, groupRoutes, assignmentRoutes, analyticsRoutes
│   │   ├── services/        # Business logic & parameterized SQL transactions
│   │   ├── utils/           # appError.js, jwt.js, password.js
│   │   ├── validators/      # Input normalization & validation
│   │   ├── app.js           # Express app wiring
│   │   └── server.js        # Startup DB check & graceful shutdown
│   ├── tests/               # Integration suites (auth, groups, assignments, submissions & analytics, courses, group acks)
│   ├── Dockerfile
│   └── package.json
├── database/
│   ├── migrations/          # Ordered SQL migrations (001 through 010)
│   └── seeds/
├── frontend/
│   ├── public/
│   │   └── images/          # joineazy-hero.png (landing page asset)
│   ├── src/
│   │   ├── api/             # Centralized fetch client & domain API wrappers (auth, course, group, assignment, submission, analytics)
│   │   ├── components/      # Reusable UI primitives (ProgressRing, ProgressBar, SearchInput, etc.), routing guards, domain cards/modals
│   │   ├── context/         # AuthContext, ThemeContext, ToastContext
│   │   ├── hooks/           # useAsync, useMotion (count-up, reduced-motion)
│   │   ├── layouts/         # AuthLayout, DashboardLayout (side rail + mobile drawer)
│   │   ├── pages/           # LandingPage.jsx, auth/, student/ (incl. StudentCourseDetailPage), admin/ (incl. AdminCoursesPage, AdminCourseDetailPage)
│   │   ├── styles/          # tokens.css (Charcoal + Silver + Violet & Light mode tokens)
│   │   └── utils/           # constants.js, formatters.js, studentData.js
│   ├── .gitignore
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vercel.json          # SPA rewrite rules for Vercel
│   └── package.json
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## PostgreSQL Database Schema & ER Diagram

### Tables

1. **`users`**: Registered `student` and `admin` accounts (`id`, `name`, `email` unique, `student_code` optional unique, `password_hash`, `role`, `created_at`, `updated_at`).
2. **`groups`**: Student-created teams (`id`, `name`, `created_by` → `users.id ON DELETE RESTRICT`, `created_at`, `updated_at`).
3. **`group_members`**: Many-to-many student memberships (`id`, `group_id` → `groups.id ON DELETE CASCADE`, `user_id` → `users.id ON DELETE CASCADE`, `role_in_group` `'leader' | 'member'`, `joined_at`, `UNIQUE (group_id, user_id)`).
4. **`assignments`**: Admin/Professor-created assignments (`id`, `title`, `description`, `due_date`, `onedrive_link`, `target_type` `'all_students' | 'specific_groups'`, `created_by` → `users.id ON DELETE RESTRICT`, `course_id` nullable → `courses.id ON DELETE SET NULL` via migration `009`, `created_at`, `updated_at`).
5. **`assignment_targets`**: Maps `specific_groups` assignments to groups (`id`, `assignment_id` → `assignments.id ON DELETE CASCADE`, `group_id` → `groups.id ON DELETE CASCADE`, `assigned_at`, `UNIQUE (assignment_id, group_id)`).
6. **`submission_confirmations`**: Individual student confirmation records (`id`, `assignment_id` → `assignments.id ON DELETE CASCADE`, `student_id` → `users.id ON DELETE CASCADE`, `group_id` → `groups.id ON DELETE SET NULL`, `status` `'pending_confirm' | 'confirmed'`, `step1_initiated_at`, `confirmed_at`, `updated_at`, `UNIQUE (assignment_id, student_id)`).
7. **`courses`** *(Migration `007`)*: Professor/Admin-owned courses (`id`, `code` unique, `title`, `description`, `professor_id` → `users.id ON DELETE RESTRICT`, `created_at`, `updated_at`).
8. **`course_enrollments`** *(Migration `008`)*: Maps enrolled students to courses (`id`, `course_id` → `courses.id ON DELETE CASCADE`, `student_id` → `users.id ON DELETE CASCADE`, `enrolled_at`, `UNIQUE (course_id, student_id)`).
9. **`group_submission_acknowledgments`** *(Migration `010`)*: Group-level submission acknowledgments recorded by a group leader (`id`, `assignment_id` → `assignments.id ON DELETE CASCADE`, `group_id` → `groups.id ON DELETE CASCADE`, `acknowledged_by` → `users.id ON DELETE RESTRICT`, `acknowledged_at`, `UNIQUE (assignment_id, group_id)`).
10. **`schema_migrations`**: Migration tracking table (`id`, `filename`, `checksum` SHA-256, `applied_at`) managed by `backend/src/db/migrate.js`.

### ER Diagram

```mermaid
erDiagram
    users ||--o{ groups : "creates (created_by)"
    users ||--o{ group_members : "belongs to"
    groups ||--o{ group_members : "has members"
    users ||--o{ courses : "teaches (professor_id)"
    courses ||--o{ course_enrollments : "enrolls"
    users ||--o{ course_enrollments : "enrolled in"
    courses ||--o{ assignments : "scopes (course_id)"
    users ||--o{ assignments : "posts (created_by)"
    assignments ||--o{ assignment_targets : "targets"
    groups ||--o{ assignment_targets : "receives"
    assignments ||--o{ submission_confirmations : "has confirmations"
    users ||--o{ submission_confirmations : "confirms"
    groups ||--o{ submission_confirmations : "associated group"
    assignments ||--o{ group_submission_acknowledgments : "acknowledged for"
    groups ||--o{ group_submission_acknowledgments : "acknowledges"
    users ||--o{ group_submission_acknowledgments : "leader acknowledges"

    users {
        serial id PK
        varchar name
        varchar email UK
        varchar student_code UK
        text password_hash
        varchar role
        timestamptz created_at
        timestamptz updated_at
    }

    groups {
        serial id PK
        varchar name
        int created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    group_members {
        serial id PK
        int group_id FK
        int user_id FK
        varchar role_in_group
        timestamptz joined_at
    }

    assignments {
        serial id PK
        varchar title
        text description
        timestamptz due_date
        text onedrive_link
        varchar target_type
        int created_by FK
        int course_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    courses {
        serial id PK
        varchar code UK
        varchar title
        text description
        int professor_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    course_enrollments {
        serial id PK
        int course_id FK
        int student_id FK
        timestamptz enrolled_at
    }

    group_submission_acknowledgments {
        serial id PK
        int assignment_id FK
        int group_id FK
        int acknowledged_by FK
        timestamptz acknowledged_at
    }

    assignment_targets {
        serial id PK
        int assignment_id FK
        int group_id FK
        timestamptz assigned_at
    }

    submission_confirmations {
        serial id PK
        int assignment_id FK
        int student_id FK
        int group_id FK
        varchar status
        timestamptz step1_initiated_at
        timestamptz confirmed_at
        timestamptz updated_at
    }
```

---

## Authentication & Security Architecture

- **HttpOnly Cookie JWT Transport**: Upon `POST /api/auth/login`, the backend signs a JWT (`sub: user.id`, `role: user.role`) and sets an `HttpOnly` cookie (`joineazy_token`): `SameSite=Lax` for local development, and `SameSite=None; Secure` in cross-origin production (configured via `COOKIE_SAME_SITE=none` when `NODE_ENV=production`). Tokens are never stored in `localStorage`.
- **Role Isolation**: Public registration (`POST /api/auth/register`) always assigns `role = 'student'` regardless of client input. Admin accounts are provisioned exclusively via CLI (`npm run admin:create`).
- **Password Security**: Passwords require 8–128 characters with at least one letter and one number, hashed with `bcryptjs` (`BCRYPT_SALT_ROUNDS`, default `12`). Unknown login emails execute a dummy bcrypt comparison to reduce timing differences and return a generic `401 Invalid email or password`.
- **Rate Limiting & CORS**: `POST /api/auth/login` is protected by `express-rate-limit` (10 requests per 15-minute window). CORS allows `CORS_ORIGIN` with `credentials: true`.
- **Input & SQL Safety**: All queries use parameterized `$1, $2, ...` placeholders; route IDs are validated as positive integers; emails are trimmed/lowercased; `student_code` values are trimmed/uppercased; assignment resource links are restricted to `https://` on `drive.google.com`, `docs.google.com`, `1drv.ms`, `onedrive.live.com`, `*.onedrive.live.com`, or genuine `*.sharepoint.com` subdomains.

---

## Core Workflows

### Public Landing Page (`/`)
- Serves the dark-navy/electric-blue SaaS landing page ([LandingPage.jsx](frontend/src/pages/LandingPage.jsx)) with **Login** (`/login`), **Get Started** (`/register`), and an automatic **Go to Dashboard** action for authenticated users.

### Admin & Professor Workflows (`admin` role)
- **Analytics Overview & Professor Dashboard (`/admin`)**: KPIs (`Courses Taught`, `Targeted Students`, `Total Assignments`, `Confirmation Rate` with animated `ProgressRing`), On-Time/Pending/Late submission health bar, assignment completion list, group performance, and a **Courses Taught** overview with per-course submission progress.
- **Course Management & Enrollment (`/admin/courses`, `/admin/courses/:id`)**: Create, edit, and safely delete courses (`ON DELETE SET NULL` on linked assignments), enroll/remove students by `email` or `student_code` (rejecting non-student accounts and duplicates), create course-scoped assignments, and inspect course-level analytics (`total_enrolled_students`, `total_assignments`, `confirmed_submissions`, `pending_submissions`, `completion_percentage`).
- **Assignment Management (`/admin/assignments`)**: Create and edit global or course-scoped assignments targeting either `all_students` or `specific_groups` inside atomic SQL transactions.
- **Assignment Analytics Detail (`/admin/assignments/:id`)**: Group-level progress bars (with leader acknowledgment status) and searchable/filterable student confirmation statuses.
- **Groups & Students Directories (`/admin/groups`, `/admin/students`)**: Read-only group roster monitoring and searchable student-wise completion metrics.

### Student Workflows, Course Pages & Two-Step Confirmation
1. **Student Dashboard & Course Pages (`/student`, `/student/courses/:id`)**: Students view KPIs (`ProgressRing` completion rate), enrolled courses, and individual course detail pages showing course assignments, deadlines, and confirmation statuses.
2. **Group Management (`/student/groups`)**: Students create groups (automatically inserted as `'leader'` in the same transaction) and leaders add/remove teammates by normalized `email` or `student_code` (admins cannot join groups; the creator/final leader cannot be removed).
3. **Assignment Viewing (`/student/assignments`, `/student/assignments/:id`)**: Students see `all_students` assignments plus `specific_groups` assignments for groups they belong to, scoped to their enrolled courses when `course_id` is set (deduplicated via `EXISTS`).
4. **Two-Step Confirmation & Group Leader Acknowledgment**:
   - **Step 1 (`POST /api/assignments/:id/confirmation/start`)**: Records `status = 'pending_confirm'` and `step1_initiated_at = NOW()`.
   - **Step 2 (`POST /api/assignments/:id/confirmation/confirm`)**: Requires an irreversible modal confirmation in the UI, sets `status = 'confirmed'` and `confirmed_at = NOW()`, and classifies `is_late` (`confirmed_at > due_date`) server-side. Late confirmations remain allowed and cannot be reversed (`409 Conflict`).
   - **Group Leader Acknowledgment (`POST /api/assignments/:id/groups/:groupId/acknowledge`)**: For `specific_groups` assignments, only a group `leader` can acknowledge the group submission; once acknowledged, the acknowledgment status and timestamp are reflected for all members of that group.

### Multi-Group Analytics Deduplication
- A student belonging to multiple targeted groups on the same assignment is counted **once** in overview, assignment, and student analytics by using `UNION` CTEs on `(assignment_id, student_id)` rather than `UNION ALL`.

---

## API Reference

Base URL: `/api` (via Nginx proxy on `http://localhost:5173/api` or directly on `http://localhost:5000/api`).

### Health

| Method | Route | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifies API and PostgreSQL (`SELECT 1`) connectivity |

### Authentication (`/api/auth`)

| Method | Route | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Registers a new `student` account (`201`) |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticates user and sets HttpOnly JWT cookie (`200`) |
| `POST` | `/api/auth/logout` | Public | Clears authentication cookie (`200`) |
| `GET` | `/api/auth/me` | Authenticated | Returns current authenticated user profile (`200`) |

<details>
<summary>Auth Request & Response Examples</summary>

```json
// POST /api/auth/register
{
  "name": "Aarav Sharma",
  "email": "aarav@joineazy.edu",
  "student_code": "STU101",
  "password": "Password123"
}

// 201 Created
{
  "status": "ok",
  "user": {
    "id": 1,
    "name": "Aarav Sharma",
    "email": "aarav@joineazy.edu",
    "student_code": "STU101",
    "role": "student",
    "created_at": "2026-12-20T08:00:00.000Z",
    "updated_at": "2026-12-20T08:00:00.000Z"
  }
}
```

</details>

### Groups (`/api/groups`)

| Method | Route | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/groups` | `student` | Creates group & inserts creator as `'leader'` (`201`) |
| `GET` | `/api/groups` | Authenticated | Student: own groups; Admin: all groups (`200`) |
| `GET` | `/api/groups/:id` | Authenticated | Group details & members (members or `admin` only) (`200`) |
| `PATCH` | `/api/groups/:id` | `student` (Leader) | Updates group `name` (`200`) |
| `POST` | `/api/groups/:id/members` | `student` (Leader) | Adds student by `email` or `student_code` (`201`) |
| `DELETE` | `/api/groups/:id/members/:userId` | `student` (Leader) | Removes member; blocks removing creator/final leader (`200`) |

<details>
<summary>Group Request & Response Examples</summary>

```json
// POST /api/groups
{ "name": "Team Phoenix" }

// POST /api/groups/1/members
{ "email": "priya@joineazy.edu" }
// or
{ "student_code": "STU102" }
```

</details>

### Courses (`/api/courses`)

| Method | Route | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/courses` | `admin` | Creates a course owned by the authenticated professor/admin (`201`) |
| `GET` | `/api/courses` | Authenticated | Admin: courses taught; Student: enrolled courses (`200`) |
| `GET` | `/api/courses/:id` | Authenticated | Course details, assignments, and (for admin) enrolled students (`200`) |
| `PATCH` | `/api/courses/:id` | `admin` | Updates course `code`, `title`, or `description` (`200`) |
| `DELETE` | `/api/courses/:id` | `admin` | Deletes course (`assignments.course_id` set to `NULL`) (`200`) |
| `GET` | `/api/courses/:id/students` | `admin` | Lists students enrolled in the course (`200`) |
| `POST` | `/api/courses/:id/students` | `admin` | Enrolls a student by `email` or `student_code` (`201`) |
| `DELETE` | `/api/courses/:id/students/:studentId` | `admin` | Removes a student from the course (`200`) |
| `GET` | `/api/courses/:id/analytics` | `admin` | Course enrollment, assignment, and submission completion stats (`200`) |

### Assignments & Submissions (`/api/assignments`)

| Method | Route | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/assignments` | `admin` | Creates assignment (`all_students` or `specific_groups`, optional `course_id`) (`201`) |
| `GET` | `/api/assignments` | Authenticated | Admin: all; Student: applicable & enrolled-course assignments (`200`) |
| `GET` | `/api/assignments/:id` | Authenticated | Assignment details subject to visibility (`200`) |
| `PATCH` | `/api/assignments/:id` | `admin` | Updates fields & syncs `assignment_targets` (`200`) |
| `POST` | `/api/assignments/:id/confirmation/start` | `student` | Step 1: initiates confirmation (`201` / `200`) |
| `POST` | `/api/assignments/:id/confirmation/confirm` | `student` | Step 2: finalizes confirmation & computes `is_late` (`200`) |
| `GET` | `/api/assignments/:id/confirmation` | `student` | Returns confirmation state & `group_progress` (`200`) |
| `POST` | `/api/assignments/:id/groups/:groupId/acknowledge` | `student` (Leader) | Leader-only group submission acknowledgment (`201`) |

<details>
<summary>Assignment & Confirmation Request / Response Examples</summary>

```json
// POST /api/assignments
{
  "title": "Week 4 Systems Design Report",
  "description": "Upload PDF to the shared folder.",
  "due_date": "2027-01-15T18:00:00.000Z",
  "onedrive_link": "https://1drv.ms/f/s!ExampleFolder",
  "target_type": "specific_groups",
  "group_ids": [1, 2]
}

// POST /api/assignments/1/confirmation/confirm -> 200 OK
{
  "status": "ok",
  "confirmation": {
    "id": 10,
    "assignment_id": 1,
    "student_id": 2,
    "group_id": 1,
    "status": "confirmed",
    "step1_initiated_at": "2026-12-21T04:00:00.000Z",
    "confirmed_at": "2026-12-21T04:01:00.000Z",
    "due_date": "2027-01-15T18:00:00.000Z",
    "is_late": false,
    "timeliness": "on_time"
  }
}
```

</details>

### Analytics (`/api/analytics` — `admin` only)

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/analytics/overview` | Global counts (`total_assignments`, `total_students_targeted`, `total_confirmed`, `total_pending`, `on_time_confirmations`, `late_confirmations`, `confirmation_percentage`) |
| `GET` | `/api/analytics/assignments` | Per-assignment confirmation stats |
| `GET` | `/api/analytics/assignments/:id` | Assignment summary, `group_breakdown`, and `student_statuses` |
| `GET` | `/api/analytics/groups` | Per-group member counts, applicable assignments, and completion % |
| `GET` | `/api/analytics/students` | Per-student assigned, confirmed, pending, on-time, late counts, and % |

---

## Environment Variables

Template files are provided at `.env.example`, `backend/.env.example`, and `frontend/.env.example`. Never commit `.env` files.

### Root `.env` (Docker Compose)

| Variable | Description | Example / Placeholder |
| :--- | :--- | :--- |
| `POSTGRES_DB` | PostgreSQL database name | `joineazy_db` |
| `POSTGRES_USER` | PostgreSQL username | `your_postgres_user` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `your_postgres_password` |
| `POSTGRES_PORT` | Host port mapped to container `5432` | `5433` |
| `NODE_ENV` | Runtime mode (`development` for local HTTP cookies, `production` for HTTPS) | `development` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |
| `JWT_SECRET` | Signing secret (minimum 32 characters) | `replace_with_a_long_random_secret_at_least_32_chars` |
| `JWT_EXPIRES_IN` | JWT expiration duration | `1d` |
| `BCRYPT_SALT_ROUNDS` | Bcrypt work factor (`10`–`15`) | `12` |
| `AUTH_COOKIE_NAME` | HttpOnly cookie name | `joineazy_token` |

### `backend/.env` (Non-Docker Local Backend)

Includes `PORT=5000`, `DB_HOST=localhost`, `DB_PORT=5433`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=false` (or `DATABASE_URL` with `DB_SSL=true` for managed PostgreSQL), `COOKIE_SAME_SITE=lax` (`none` for cross-origin Vercel + Render production), `CORS_ORIGIN` (comma-separated allowed origins), `JWT_SECRET` (minimum 32 characters), `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`, and `AUTH_COOKIE_NAME`.

### `frontend/.env` (Non-Docker Local Frontend)

- `VITE_API_URL=http://localhost:5000/api` (Docker builds pass `VITE_API_URL=/api` for Nginx proxying; Vercel production sets `VITE_API_URL=https://<your-render-service>.onrender.com/api`).

---

## Getting Started (Docker Compose)

1. Copy `.env.example` to `.env` and configure your credentials:
   ```bash
   cp .env.example .env
   ```

2. Build and start all services (`postgres`, `backend`, `frontend`):
   ```bash
   docker compose up -d --build
   ```
   - **Frontend:** `http://localhost:5173`
   - **Backend API:** `http://localhost:5000/api/health`
   - **PostgreSQL:** `localhost:5433` (persisted in named volume `postgres_data`)

3. Check container health:
   ```bash
   docker compose ps
   ```

4. Provision an Admin account inside the running backend container:
   ```bash
   docker compose exec -e ADMIN_NAME="Admin" -e ADMIN_EMAIL="admin@university.edu" -e ADMIN_PASSWORD="StrongPassword1" backend npm run admin:create
   ```

5. Stop containers (preserves `postgres_data`):
   ```bash
   docker compose down
   ```

---

## Local Development Setup (Without Docker)

1. Start PostgreSQL (either local or `docker compose up -d postgres`).
2. Configure `backend/.env` and `frontend/.env` from their `.env.example` templates.
3. Install dependencies and run migrations:
   ```bash
   npm install --prefix backend
   npm install --prefix frontend
   npm run migrate:status --prefix backend
   npm run migrate --prefix backend
   ```
4. Provision an Admin account (optional):
   ```bash
   ADMIN_NAME="Admin" ADMIN_EMAIL="admin@university.edu" ADMIN_PASSWORD="StrongPassword1" npm run admin:create --prefix backend
   ```
5. Start backend and frontend dev servers in separate terminals:
   ```bash
   npm run dev --prefix backend
   npm run dev --prefix frontend
   ```

---

## Production Deployment (Vercel + Render + Neon)

- **Live Frontend:** https://joineazy-frontend-one.vercel.app
- **Live Backend:** https://joineazy-backend-jgn5.onrender.com (Health: `/api/health`)

1. **Neon PostgreSQL:** Provision a database and copy its `DATABASE_URL` (`?sslmode=require`).
2. **Render (Backend Web Service):**
   - Root Directory: `.` (repository root, so `database/migrations/` is available)
   - Build Command: `npm ci --prefix backend`
   - Start Command: `npm run migrate --prefix backend && npm run start --prefix backend`
   - Health Check Path: `/api/health`
   - Env Vars: `NODE_ENV=production`, `DATABASE_URL`, `DB_SSL=true`, `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`, `COOKIE_SAME_SITE=none`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `BCRYPT_SALT_ROUNDS=12`, `AUTH_COOKIE_NAME=joineazy_token`
   - Initialize the production admin account via Render Shell (`npm run admin:create --prefix backend` with `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
3. **Vercel (Frontend):**
   - Root Directory: `frontend` (includes `frontend/vercel.json` for SPA routing)
   - Install Command: `npm install`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Env Var: `VITE_API_URL=https://<your-render-service>.onrender.com/api`

---

## Testing & Verification

### Commands

```bash
# Frontend production build
npm run build --prefix frontend

# Backend integration test suites (run against local PostgreSQL on port 5433)
node backend/tests/test_assignments.mjs
node backend/tests/test_submissions_analytics.mjs
node backend/tests/test_courses.mjs
node backend/tests/test_group_acknowledgments.mjs
```

### Verified Results

- **Frontend Production Build (`npm run build --prefix frontend`):** Passed (`2314` modules transformed, built in `24.07s` with `dist/index.html`, `dist/assets/*.css`, `dist/assets/*.js`).
- **Assignment Management Suite (`backend/tests/test_assignments.mjs`):** 24/24 test cases passed (`ALL_24_ASSIGNMENT_TESTS_PASSED`).
- **Submission & Analytics Suite (`backend/tests/test_submissions_analytics.mjs`):** Passed (`ALL_SUBMISSION_AND_ANALYTICS_TESTS_PASSED`) using baseline-relative assertions so it runs repeatably without requiring an empty `users` table.
- **Course Management & Enrollment Suite (`backend/tests/test_courses.mjs`):** 6/6 test groups passed (`ALL_COURSE_TESTS_PASSED`: creation, duplicate check, enrollment by email/student_code, isolation, course analytics, update, and `ON DELETE SET NULL` delete safety).
- **Group Leader Acknowledgment Suite (`backend/tests/test_group_acknowledgments.mjs`):** 7/7 test cases passed (`ALL_GROUP_ACKNOWLEDGMENT_TESTS_PASSED`: non-leader rejection, non-member rejection, non-group rejection, leader acknowledgment & duplicate prevention, member visibility, analytics update, and individual confirmation preservation).
- **Live Browser E2E & Responsive QA (Local Docker):** Verified Admin/Professor and Student portals across `1440px`, `768px`, and `375px` viewports, Dark/Light `ThemeToggle` switch, `ProgressRing`, `ProgressBar`, `AnimatedNumber`, `SearchInput`, `FloatingQuickActions` keyboard navigation, `prefers-reduced-motion: reduce`, and `0` post-login console/API errors.

---

## Technical Decisions & Trade-Offs

- **HttpOnly Cookie JWT vs. `localStorage` Bearer Token:** Chosen to protect JWTs from XSS while keeping `credentials: 'include'` simple behind Nginx's same-origin `/api/` proxy. Trade-off: local HTTP development uses `NODE_ENV=development` (`Secure=false`); production deployments must enable HTTPS with `NODE_ENV=production`.
- **No Separate Refresh-Token Table:** Keeps the database focused on the six core domain tables with configurable JWT expiry (`JWT_EXPIRES_IN`).
- **Two-Step Confirmation Without Professor Approval:** Models `pending_confirm` → `confirmed` with server-side `step1_initiated_at` and `confirmed_at` timestamps so students cannot accidentally confirm in one click, while avoiding unrequested approval queues.
- **Computed Group Progress & Analytics:** Progress percentages and on-time/late counts are computed via SQL aggregations (`UNION` CTEs) rather than stored as redundant counters, preventing stale cache drift.

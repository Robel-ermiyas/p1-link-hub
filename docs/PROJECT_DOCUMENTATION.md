# P1. Personal Website and Link Hub — Project Documentation

**Course:** SWEG5107 — Software Component Design (5th Year Software Engineering)  
**Institution:** Addis Ababa Science and Technology University  
**Submission Deadline:** 18 December 2026  
**Team Size:** 6 Members *(each owns one distinct component)*  
**Data Notice:** All profile, CV, project, contact, and click-analytics records in this repository are **100% synthetic / anonymised** per Section 10.

---

## 1. Project Overview and Scope

**P1. Personal Website and Link Hub** is a component-based web platform where an owner manages their public profile, curriculum vitae (CV), portfolio projects, and all external links (GitHub, LinkedIn, portfolio, notes, CV PDF) from a single role-protected admin console, while visitors browse the profile, click tracked links, and send inquiries through a contact form.

### Core Features Delivered
1. **Manage profile, CV / experience, and projects** (`admin-cms-service` + `/admin` console): full Add, Edit, Hide/Show, Reorder (`↑/↓`), Delete, `4:5` Profile Photo upload/removal, and live ON/OFF toggles for the Hero 3D Tech Sphere and Experience 3D Globe.
2. **Manage all links on one page** (`link-hub-service`): Add, Edit, Hide/Show, Reorder (`↑/↓`), Delete, and asynchronous click tracking.
3. **Contact form with asynchronous e-mail and in-app notification** (`notification-service` + Mailpit SMTP + `/admin` unread notification badge).
4. **Link-click report with filters and PDF / Excel / CSV export** (`report-service` + `pdfkit` / `exceljs` / Colab-ready CSV).

### Out of Scope
- **Payment integration:** Not required for P1 per Section 7 of the assignment specification (*Payment integration: No*).
- **Real personal data:** Excluded intentionally in compliance with Section 10.

---

## 2. Tool Plan and Selection Rationale (Section 3)

The assignment requires at least **two** tools from Section 3. Our team selected **three** complementary tools focused on reliability and quality of output:

| Area | Selected Tool | Why Selected & Output Produced |
|---|---|---|
| **Repositories** | **GitHub** | One public repository with `main` (release) and `develop` (integration) branches, 6 feature branches (`feat/<component>`), reviewed Pull Requests, meaningful commits by every member, setup `README.md`, and **GitHub Actions CI** (unit tests, cross-component contract test, Next.js build). |
| **Repositories & Data Analysis** | **Google Colab (Python / pandas / NumPy)** | Notebook `analytics/link_clicks_analysis.ipynb` cleans, transforms, and visualizes synthetic click data (`link_clicks_synthetic.csv`) by day, country, device, and link title, exporting a multi-sheet Excel summary. Linked directly from `README.md`. |
| **Collaboration** | **Trello** | Lightweight Kanban board (`To Do / Doing / Review / Done`) tracking all 6 components, contracts, tests, docs, and demo rehearsal across our team. **[View Trello Board →](https://trello.com/b/rWJX1Bkm/p1-personal-website-link)** |

---

## 3. Components, Responsibilities, and Interfaces (Sections 5 & 6)

Our system comprises **6 independently packaged application components** (exceeding the minimum of 5), plus 3 supporting infrastructure containers (PostgreSQL 16, Redis 7, Mailpit SMTP).

| Component | Owner | Port | Responsibility | Provided Interface | Required Interface |
|---|---|---|---|---|---|
| **`auth-service`** | Kaleab Birhanu (`ETS0730/15`) | `4001` | User login, `bcrypt` verification, JWT issuing/verification, RBAC (`ADMIN`, `VIEWER`) | `POST /api/auth/login`, `GET /api/auth/verify`, `GET /api/auth/roles` | PostgreSQL (`users`) |
| **`admin-cms-service`** | Robel Ermiyas (`ETS1152/15`) | `4002` | Owner profile, photo, visual toggles, CV/Experience & Projects CRUD + reorder | `GET/PUT /api/cms/profile`, `GET/POST/PUT/PATCH/DELETE /api/cms/cv`, `.../projects` | `auth-service` (`/verify`), PostgreSQL |
| **`link-hub-service`** | Haymanot Girma (`ETS0651/15`) | `4003` | Link CRUD, reorder, visibility toggle, click counter & event publishing | `GET/POST/PUT/PATCH/DELETE /api/links`, `POST /api/links/:id/click` | `auth-service`, PostgreSQL, Redis Pub/Sub (`link.clicked`) |
| **`public-web`** | Heaven Tadesse (`ETS0655/15`) | `3000` | Public editorial profile, link hub, projects, CV, contact form, and `/admin` console | Web UI routes `/` and `/admin` | All 5 REST component APIs |
| **`notification-service`** | Helen Zelalem (`ETS0660/15`) | `4004` | Contact form ingestion, Redis consumer, SMTP email & in-app alert logging | `POST /api/contact`, `GET /api/notifications`, `GET /api/contact/messages` | `auth-service`, PostgreSQL, Redis (`contact.submitted`), Mailpit SMTP |
| **`report-service`** | Helen Lemessa (`ETS0659/15`) | `4005` | Click event consumer, multi-filter analytics, PDF / Excel / CSV exports | `GET /api/reports/clicks`, `GET /api/reports/clicks/export?format=pdf\|xlsx\|csv` | `auth-service`, PostgreSQL, Redis (`link.clicked`) |

---

## 4. Common Features Implementation (Section 6)

- **Authentication & Roles (`auth-service`)**: Login with JWT bearer tokens and **two distinct roles**:
  - `ADMIN` — full CRUD access to profile, CV, projects, links, reordering, visibility, reports, and notification logs.
  - `VIEWER` — read-only access to reports and notification logs; mutating CMS/link endpoints return HTTP `403 Forbidden`.
- **Notification Component (`notification-service`)**: Event-driven via Redis Pub/Sub (`contact.submitted`). Sends formatted SMTP email to **Mailpit** (`http://localhost:8025`) and records an in-app notification row in PostgreSQL.
- **Report Management Component (`report-service`)**: Supports filtering by **date range, country, device, and link ID**, with binary downloads in **PDF (`pdfkit`), Excel (`exceljs`), and Colab-ready CSV**.
- **Payment Integration**: Explicitly **not required** for P1.

---

## 5. Meeting Section 5 Component Design Requirements

### 5.1 UML Component Diagram (Ball-and-Socket Notation)
See [`docs/diagrams/component_diagram.svg`](diagrams/component_diagram.svg) for the full ball-and-socket (`○—` provided, `)—` required) diagram showing all 6 components, synchronous OpenAPI REST connections, and asynchronous Redis Pub/Sub channels.

### 5.2 Interface Contracts
- **REST APIs:** [`contracts/openapi.yaml`](../contracts/openapi.yaml) (OpenAPI 3.0.3)
- **Async Events:** [`contracts/asyncapi.yaml`](../contracts/asyncapi.yaml) (AsyncAPI 2.6.0 — channels `link.clicked` and `contact.submitted`)

### 5.3 Reuse and Evaluation Criteria (Chapter 5)

Rather than building commodity infrastructure from scratch, we reused mature components evaluated against **functionality, compatibility, reliability, documentation, license, and maintenance**:

| Reused Component | Used In | Why Selected Over Alternatives |
|---|---|---|
| **`jsonwebtoken` + `bcryptjs`** | `auth-service` | Standard, well-audited JWT signing and adaptive password hashing; avoids fragile custom cryptography. MIT license, active maintenance. |
| **`nodemailer` + Mailpit** | `notification-service` | Safe local SMTP capture with a live inspection web UI (`:8025`); zero external credentials needed for grading/demos. |
| **`exceljs` + `pdfkit`** | `report-service` | Pure Node.js streaming generators for `.xlsx` and `.pdf` with no headless browser dependency; small Docker image footprint. |
| **PostgreSQL 16 + Redis 7** | Shared infra | Proven ACID storage and lightweight Pub/Sub event broker with official Alpine container images and simple health checks. |
| **Next.js + Tailwind CSS + Lucide** | `public-web` | Rapid component-based UI development, TypeScript safety, standalone Docker output, and crisp accessible icons. |

### 5.4 Composition Style and Integration Pattern
- **Composition Style:** **Hybrid — Hierarchical (Layered) + Event-Driven.**
  - Hierarchical: `public-web` consumes REST services which depend on `auth-service` and PostgreSQL.
  - Event-driven: `link-hub-service` and `notification-service` publish domain events (`link.clicked`, `contact.submitted`) consumed asynchronously.
- **Integration Pattern:** **Loose coupling & mediated asynchronous messaging** via versioned contracts (OpenAPI + AsyncAPI) and Redis Pub/Sub. If `report-service` or Mailpit is temporarily slow, visitor link clicks and contact submissions remain responsive.

### 5.5 Packaging and Deployment
- Every deployable component has its own `Dockerfile` (`node:20-alpine` with health checks; multi-stage standalone build for Next.js).
- The root [`docker-compose.yml`](../docker-compose.yml) builds and starts the entire 9-container system in one command:
  ```bash
  docker compose up --build
  ```

### 5.6 Testing Strategy
- **Unit tests** (Node.js native `node --test` runner) inside each backend component:
  - `auth-service/tests/auth.test.js`
  - `admin-cms-service/tests/validators.test.js`
  - `link-hub-service/tests/links.test.js`
  - `notification-service/tests/notifier.test.js`
  - `report-service/tests/reports.test.js`
- **Integration & Contract test**:
  - `tests/integration/contract.test.js` verifies OpenAPI/AsyncAPI completeness, `link-hub` → `report-service` event compatibility, and contact validation → email formatting.
- **CI Automation**: `.github/workflows/ci.yml` executes all unit tests, the integration contract test, and the Next.js production build on every push and PR to `develop` or `main`.

---

## 6. Citations & Tool / AI Usage Disclosure (Section 10)

### Libraries, Frameworks & Services Reused
- Express (`expressjs/express`), PostgreSQL driver (`brianc/node-postgres`), Redis client (`redis/node-redis`)
- Authentication: `jsonwebtoken`, `bcryptjs`
- Notifications: `nodemailer`, `axllent/mailpit`
- Reports: `exceljs`, `pdfkit`
- Frontend: `next`, `react`, `tailwindcss`, `lucide-react`
- Data analysis: `pandas`, `numpy`, `matplotlib` (Google Colab)
- Infrastructure: `postgres:16-alpine`, `redis:7-alpine`, `node:20-alpine`, Docker Compose, GitHub Actions

### AI Tool Usage Disclosure
- **Assistant used:** Google Antigravity / Gemini coding assistant.
- **How it was used:** Helped interpret the assignment rubric, scaffold initial boilerplate for the 6-component architecture, draft OpenAPI/AsyncAPI contracts, draft unit/contract test templates, generate the synthetic CSV/Colab starter notebook, and draft documentation outlines.
- **Team verification:** Each team member reviewed, ran locally, tested, committed on their own feature branch (`feat/*`), and prepared to explain and demo their assigned component.

---

## 7. Appendix — System Workflows
See [`docs/diagrams/workflows.md`](diagrams/workflows.md) for the Business Process, Component Interaction Sequence, Data Flow, and CI/CD diagrams.

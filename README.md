# P1. Personal Website and Link Hub

A component-based personal website and unified link hub built with **6 containerized application components**, explicit **OpenAPI 3.0** and **AsyncAPI 2.6** interface contracts, **event-driven Redis Pub/Sub messaging**, **Mailpit SMTP + in-app notifications**, **filtered PDF / Excel / CSV reporting**, **two-role RBAC authentication**, **GitHub Actions CI**, and a **Google Colab data-analysis notebook**.

> **Data Notice (Section 10):** All profile, CV, project, contact, and click-analytics records in this repository are **100% synthetic / anonymised**. No real personal data is stored.

---

## Preview

| Public Hero & 3D Tech Stack Sphere | Experience & 3D Planetary Globe |
|---|---|
| ![Public Hero with Rotating 3D Tech Stack Sphere](docs/screenshots/hero_sphere.gif) | ![Experience Section with Rotating 3D Globe](docs/screenshots/experience_globe.gif) |

| About Portrait & Link Hub | Owner Console — Reports & Export (`/admin`) |
|---|---|
| ![About and Link Hub](docs/screenshots/about_links.png) | ![Admin Reports Dashboard](docs/screenshots/admin_reports.png) |

---

## 1. Key Features (P1 Requirements)

1. **Manage Profile, CV / Experience & Projects**
   - Public editorial portfolio with `4:5` portrait frame, interactive **3D Tech Stack Sphere** (toggleable), project inspection drawer, and **3D Planetary Globe** experience timeline (toggleable).
   - Full **Add, Edit, Hide/Show, Reorder (↑/↓), and Delete** controls in `/admin` (`admin-cms-service`), plus **Profile Photo** upload/removal.
2. **Manage All Links on One Page**
   - Public Link Hub with click tracking (`POST /api/links/:id/click`) that emits `link.clicked` events asynchronously.
   - Full **Add, Edit, Hide/Show, Reorder (↑/↓), and Delete** controls in `/admin` (`link-hub-service`).
3. **Contact Form with Event-Driven Notification**
   - Public contact form triggers `contact.submitted` over Redis Pub/Sub → sends SMTP email to **Mailpit** (`:8025`) and persists an **in-app notification** surfaced in `/admin` with an unread counter badge.
4. **Link-Click Report with Filters & Multi-Format Export**
   - Consumes `link.clicked` events into PostgreSQL, filters by **country, device, and date range**, and exports to **PDF (`pdfkit`)**, **Excel (`exceljs`)**, and **Colab-ready CSV**.
5. **Payment Integration**
   - Explicitly **not required** for P1 per Section 7 of the assignment specification (*Payment integration: No*).

---

## 2. Tool Plan & Selection Rationale (Section 3)

| Area | Selected Tool | Why Selected & Output Produced |
|---|---|---|
| **1. Repositories** | **GitHub** | `main` (stable releases) + `develop` (integration) + feature branches (`feat/<component>`), peer-reviewed Pull Requests, meaningful commits per member, setup `README.md`, and **GitHub Actions CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)). |
| **1 & 4. Repositories & Data Analysis** | **Google Colab (Python · pandas · NumPy)** | Notebook [`analytics/link_clicks_analysis.ipynb`](analytics/link_clicks_analysis.ipynb) cleans, aggregates, and plots link clicks by **day, country, device, and link title** from synthetic/exported CSV data ([`analytics/link_clicks_synthetic.csv`](analytics/link_clicks_synthetic.csv)). **[Open in Google Colab →](https://colab.research.google.com/drive/10LYz-H-znVB4GiYExg2J9zjyw5TIo68n?usp=sharing)** |
| **2. Collaboration** | **Trello** | Lightweight Kanban board (`To Do / Doing / Review / Done`) coordinating all 6 components, contracts, tests, docs, and demo prep. **[View Trello Board →](https://trello.com/b/rWJX1Bkm/p1-personal-website-link)** |

---

## 3. Component Architecture & Interfaces (Sections 5 & 6)

![UML Ball-and-Socket Component Diagram](docs/diagrams/component_diagram.svg)

| Component | Port | Owner | Responsibility | Provided Interface | Required Interface |
|---|---|---|---|---|---|
| **`public-web`** | `3000` | Heaven Tadesse | Next.js (TypeScript + Tailwind) Public Site (`/`) & Owner Console (`/admin`) | Web UI (`/`, `/admin`) | All 5 backend REST APIs (`4001`–`4005`) |
| **`auth-service`** | `4001` | Kaleab Birhanu | Login, `bcrypt` verification, JWT issuing/verification, 2-role RBAC (`ADMIN`, `VIEWER`) | `POST /api/auth/login`, `GET /api/auth/verify`, `GET /api/auth/roles` | PostgreSQL (`users`) |
| **`admin-cms-service`** | `4002` | Robel Ermiyas | Profile, photo, visual toggles, CV/Experience & Projects CRUD + reorder | `GET/PUT /api/cms/profile`, `GET/POST/PUT/PATCH/DELETE /api/cms/cv`, `.../projects` | `auth-service` (`/verify`), PostgreSQL |
| **`link-hub-service`** | `4003` | Haymanot Girma | Links CRUD, reorder, visibility toggle, click tracking & event publisher | `GET/POST/PUT/PATCH/DELETE /api/links`, `POST /api/links/:id/click` | `auth-service`, PostgreSQL, Redis (`link.clicked`) |
| **`notification-service`** | `4004` | Helen Zelalem | Contact form ingestion, Redis consumer, SMTP email & in-app alert logging | `POST /api/contact`, `GET /api/notifications`, `GET /api/contact/messages` | `auth-service`, PostgreSQL, Redis (`contact.submitted`), Mailpit SMTP |
| **`report-service`** | `4005` | Helen Lemessa | Click event consumer, multi-filter analytics, PDF / Excel / CSV exports | `GET /api/reports/clicks`, `GET /api/reports/clicks/export?format=pdf\|xlsx\|csv` | `auth-service`, PostgreSQL, Redis (`link.clicked`) |

### Interface Contracts, Composition & Reuse
- **Contracts:** [`contracts/openapi.yaml`](contracts/openapi.yaml) (OpenAPI 3.0.3) and [`contracts/asyncapi.yaml`](contracts/asyncapi.yaml) (AsyncAPI 2.6.0).
- **Composition Style:** **Hybrid — Hierarchical (Layered) + Event-Driven** (`public-web` → REST components → PostgreSQL, plus async domain events `link.clicked` and `contact.submitted`).
- **Integration Pattern:** **Loose coupling & mediated asynchronous messaging** via versioned REST contracts and Redis Pub/Sub.
- **Reused Components (Chapter 5 Criteria):** `jsonwebtoken` + `bcryptjs` (auth security), `nodemailer` + `axllent/mailpit` (sandboxed email delivery), `exceljs` + `pdfkit` (binary report generation), `PostgreSQL 16` + `Redis 7`, and `Next.js` + `Tailwind CSS` + `Lucide`. See [`docs/PROJECT_DOCUMENTATION.md`](docs/PROJECT_DOCUMENTATION.md) for the full evaluation matrix.

---

## 4. Quick Start (Docker Compose)

Every deployable component has its own `Dockerfile` and the full 9-container stack starts with one command:

```bash
cp .env.example .env   # optional — defaults work out of the box
docker compose up --build
```

Open in your browser:
- **Public Website & Link Hub:** http://localhost:3000
- **Owner Console (`/admin`):** http://localhost:3000/admin
- **Mailpit Email Inbox:** http://localhost:8025

### Synthetic Demo Accounts (`auth-service` — 2 Roles)
| Role | Email | Password | Permissions |
|---|---|---|---|
| `ADMIN` | `admin@example.dev` | `Admin123!` | Full CRUD, reorder, hide/show, photo & visual toggles, reports, notifications |
| `VIEWER` | `viewer@example.dev` | `Viewer123!` | Read-only access to reports, exports & notification logs (`403` on mutations) |

---

## 5. Testing & CI/CD

- **Unit tests** (`node --test`) in every backend service (`services/*/tests/*.test.js`).
- **Integration & Contract test** (`tests/integration/contract.test.js`) verifying OpenAPI/AsyncAPI contract completeness and cross-service payload compatibility (`link-hub` → `report-service`, `contact` → `notification-service`).

```bash
# Run integration & contract test
node --test tests/integration/contract.test.js

# Run unit tests inside Docker containers
docker compose exec auth-service npm test
docker compose exec admin-cms-service npm test
docker compose exec link-hub-service npm test
docker compose exec notification-service npm test
docker compose exec report-service npm test
```

### Git Branching Workflow
- **`main`** — protected release branch (demo-ready).
- **`develop`** — integration branch; all 6 component branches (`feat/*`) merge into `develop` via peer-reviewed Pull Requests with green GitHub Actions CI.

---

## 6. Documentation & Citations

- **Final Project Documentation (PDF — 12 pages):** [`docs/P1_Personal_Website_and_Link_Hub_Documentation.pdf`](docs/P1_Personal_Website_and_Link_Hub_Documentation.pdf)
- **Project Documentation (Markdown source):** [`docs/PROJECT_DOCUMENTATION.md`](docs/PROJECT_DOCUMENTATION.md)
- **System Workflows (Business, Sequence, Data Flow, CI/CD):** [`docs/diagrams/workflows.md`](docs/diagrams/workflows.md)
- **Citations & AI Disclosure:** Documented in Section 6 of [`docs/PROJECT_DOCUMENTATION.md`](docs/PROJECT_DOCUMENTATION.md) (all open-source packages, Docker images, synthetic data, and AI assistant usage disclosed).

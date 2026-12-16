# P1. Personal Website and Link Hub

**AASTU · Software Engineering · SWEG5107 — Software Component Design (Group Project)**

A modular, component-based personal website and unified link hub built with **6 containerized application components**, explicit **OpenAPI 3.0** and **AsyncAPI 2.6** contracts, **event-driven Redis Pub/Sub messaging**, **Mailpit SMTP notifications**, **filtered PDF/Excel reporting**, **RBAC authentication**, **GitHub Actions CI**, and a **Google Colab analytics notebook**.

> **Data Notice:** All profile, CV, project, contact, and click-analytics data in this repository are **synthetic / anonymised** per Section 10 of the assignment brief.

---

## Architecture Overview

![UML Ball-and-Socket Component Diagram](docs/diagrams/component_diagram.svg)

| Component | Port | Owner | Responsibility |
|---|---|---|---|
| `apps/public-web` | `3000` | Member 4 | Next.js (TypeScript + Tailwind) Public Profile, Link Hub, Contact Form & `/admin` Console |
| `services/auth-service` | `4001` | Member 2 | Login, JWT, bcrypt, RBAC (`ADMIN`, `VIEWER`) |
| `services/admin-cms-service` | `4002` | Member 1 | Profile, CV, and Projects CRUD API |
| `services/link-hub-service` | `4003` | Member 3 | Links CRUD, reorder, hide/show, click tracking & `link.clicked` publisher |
| `services/notification-service` | `4004` | Member 5 | Contact form, `contact.submitted` worker, Mailpit SMTP & in-app alerts |
| `services/report-service` | `4005` | Member 6 | Click analytics with filters + **PDF / Excel export** |
| PostgreSQL 16 | `5432` | Shared | Persistent data store initialized from `db/init.sql` |
| Redis 7 | `6379` | Shared | Async Pub/Sub event broker |
| Mailpit | `1025` / `8025` | Shared | Local SMTP sink & inbox UI for demoing email notifications |

---

## Quick Start (Docker Compose)

1. Copy environment variables (optional — defaults work out of the box):
   ```bash
   cp .env.example .env
   ```
2. Build and start the entire 9-container system:
   ```bash
   docker compose up --build
   ```
3. Open in your browser:
   - **Public Website & Link Hub:** http://localhost:3000
   - **Admin CMS & Reports Console:** http://localhost:3000/admin
   - **Mailpit Email Inbox:** http://localhost:8025

### Synthetic Demo Accounts
| Role | Email | Password | Permissions |
|---|---|---|---|
| `ADMIN` | `admin@example.dev` | `Admin123!` | Full CRUD on profile, CV, projects, links, reports & notifications |
| `VIEWER` | `viewer@example.dev` | `Viewer123!` | Read-only access to reports, exports & notification logs |

---

## Running Tests Locally

Each backend component includes native Node.js unit tests (`node --test`), plus a cross-component contract/integration test:

```bash
# Integration & Contract test
node --test tests/integration/contract.test.js

# Per-service unit tests
cd services/auth-service && npm install && npm test
cd ../admin-cms-service && npm install && npm test
cd ../link-hub-service && npm install && npm test
cd ../notification-service && npm install && npm test
cd ../report-service && npm install && npm test
```

---

## Contracts, Docs & Tools

- **OpenAPI 3.0 Contract:** [`contracts/openapi.yaml`](contracts/openapi.yaml)
- **AsyncAPI 2.6 Contract:** [`contracts/asyncapi.yaml`](contracts/asyncapi.yaml)
- **Project Documentation (8–12 page draft):** [`docs/PROJECT_DOCUMENTATION.md`](docs/PROJECT_DOCUMENTATION.md)
- **System Workflows (Mermaid):** [`docs/diagrams/workflows.md`](docs/diagrams/workflows.md)
- **Google Colab Notebook:** [`analytics/link_clicks_analysis.ipynb`](analytics/link_clicks_analysis.ipynb) *(data: [`analytics/link_clicks_synthetic.csv`](analytics/link_clicks_synthetic.csv))*

### Git Branching Strategy (`main` + `develop`)
- `main` — always stable & demo-ready (receives release PRs from `develop`, tagged `v1.0.0`).
- `develop` — integration branch.
- `feat/<component>` — one feature branch per member, merged into `develop` via reviewed PR with passing GitHub Actions CI.

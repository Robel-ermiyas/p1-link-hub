# System Workflows (Mermaid Diagrams)

These four diagrams cover all workflow viewpoints for **P1. Personal Website and Link Hub**.

## 1. Business Process Workflow
```mermaid
flowchart LR
    A["Visitor Opens Profile"] --> B["Browse CV & Projects"]
    B --> C{"Action"}
    C -->|"Clicks Link"| D["Record Click + Publish link.clicked"]
    D --> E["Redirect to External URL"]
    C -->|"Submits Contact Form"| F["Save Message + Publish contact.submitted"]
    F --> G["Email (Mailpit) + In-App Alert"]
    H["Owner Logs In (ADMIN)"] --> I["Manage Profile, CV, Projects & Links"]
    I --> J["Filter Click Report & Export PDF/Excel"]
```

## 2. Component Interaction Sequence (Link Click + Contact Form)
```mermaid
sequenceDiagram
    actor Visitor
    participant Web as public-web (3000)
    participant LinkHub as link-hub-service (4003)
    participant Notify as notification-service (4004)
    participant Redis as Redis Pub/Sub (6379)
    participant Report as report-service (4005)
    participant Mailpit as Mailpit SMTP (1025)

    Visitor->>Web: Clicks "GitHub" link
    Web->>LinkHub: POST /api/links/{id}/click
    LinkHub->>Redis: PUBLISH link.clicked
    Redis-->>Report: Deliver link.clicked event
    Report->>Report: Persist click analytics event
    LinkHub-->>Web: 200 OK (updated click_count)

    Visitor->>Web: Submits Contact Form
    Web->>Notify: POST /api/contact
    Notify->>Redis: PUBLISH contact.submitted
    Redis-->>Notify: Worker consumes event
    Notify->>Mailpit: Send SMTP email
```

## 3. Data Flow Workflow
```mermaid
flowchart TD
    V["Visitor / Admin Inputs"] --> API["5 Microservices (REST / OpenAPI)"]
    API --> PG["PostgreSQL 16"]
    API --> RD["Redis Pub/Sub"]
    RD --> RP["report-service (4005)"]
    PG --> RP
    RP --> PDF["PDF Export (PDFKit)"]
    RP --> XLSX["Excel Export (ExcelJS)"]
    CSV["Synthetic Click CSV"] --> COLAB["Google Colab (pandas / NumPy)"]
    COLAB --> SUMMARY["Summary Excel & Charts"]
```

## 4. Deployment & CI/CD Workflow
```mermaid
flowchart LR
    DEV["Member Feature Branch (feat/*)"] --> PR["Pull Request -> develop"]
    PR --> CI["GitHub Actions: Unit + Contract + Next.js Build"]
    CI -->|"Peer Review + Green CI"| DEV_BR["develop branch"]
    DEV_BR -->|"Release PR"| MAIN["main branch (v1.0.0)"]
    MAIN --> DC["docker compose up --build"]
    DC --> LIVE["Running 9-Container Stack"]
```

-- =============================================================================
-- P1. Personal Website and Link Hub — PostgreSQL Schema & Synthetic Seed Data
-- Note: Strictly synthetic/anonymised data per assignment Section 10.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Auth & Roles Component
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'VIEWER')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Admin / CMS Component
CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  full_name TEXT NOT NULL,
  headline TEXT NOT NULL,
  tagline TEXT NOT NULL,
  bio TEXT NOT NULL,
  location TEXT NOT NULL,
  email_public TEXT NOT NULL,
  availability_status TEXT NOT NULL DEFAULT 'Open to interesting engineering work',
  cv_url TEXT NOT NULL DEFAULT '/cv-synthetic.pdf',
  avatar_url TEXT,
  show_tech_sphere BOOLEAN NOT NULL DEFAULT TRUE,
  show_globe BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cv_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('experience', 'education', 'skill', 'credential')),
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  period TEXT NOT NULL,
  summary TEXT NOT NULL,
  highlight_metric TEXT,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  role_label TEXT NOT NULL,
  summary TEXT NOT NULL,
  architecture_note TEXT NOT NULL,
  tech_stack TEXT[] NOT NULL DEFAULT '{}',
  repo_url TEXT,
  live_url TEXT,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Link Hub Component
CREATE TABLE IF NOT EXISTS links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'profile',
  description TEXT,
  icon_key TEXT NOT NULL DEFAULT 'link',
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  click_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Notification Component (Contact Form + In-App Notifications)
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'notified', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'in_app')),
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'sent',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Report Management Component (Link Click Events & Analytics)
CREATE TABLE IF NOT EXISTS link_click_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id UUID REFERENCES links(id) ON DELETE SET NULL,
  link_title TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Ethiopia',
  device TEXT NOT NULL DEFAULT 'desktop' CHECK (device IN ('desktop', 'mobile', 'tablet')),
  referrer TEXT NOT NULL DEFAULT 'direct',
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_link_clicks_clicked_at ON link_click_events(clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_link_clicks_country ON link_click_events(country);
CREATE INDEX IF NOT EXISTS idx_link_clicks_device ON link_click_events(device);

-- =============================================================================
-- Synthetic Seed Data (Idempotent)
-- Demo accounts:
--   ADMIN : admin@example.dev  / Admin123!
--   VIEWER: viewer@example.dev / Viewer123!
-- =============================================================================

INSERT INTO users (email, password_hash, full_name, role)
VALUES
  ('admin@example.dev', crypt('Admin123!', gen_salt('bf', 10)), 'Abel Tadesse', 'ADMIN'),
  ('viewer@example.dev', crypt('Viewer123!', gen_salt('bf', 10)), 'Hanna Bekele (Reviewer)', 'VIEWER')
ON CONFLICT (email) DO NOTHING;

INSERT INTO profile (id, full_name, headline, tagline, bio, location, email_public, availability_status, cv_url)
VALUES (
  1,
  'Abel Tadesse',
  'From raw contracts to systems you can trust.',
  'Software & Component Architect building modular web platforms, clean APIs, and observable pipelines.',
  'Synthetic demo persona for SWEG5107 P1. I design component-based applications with explicit interfaces, decoupled event flows, reproducible containers, and clear documentation.',
  'Addis Ababa, Ethiopia',
  'hello@example.dev',
  'Available for collaborative engineering projects',
  '#cv'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO cv_entries (category, title, organization, period, summary, highlight_metric, sort_order)
SELECT * FROM (VALUES
  ('experience', 'Backend & Systems Engineer', 'Zemen Cloud Lab (Synthetic)', '2025 – Present', 'Designed modular REST + event-driven services packaged with Docker and validated with OpenAPI contract tests.', '99.4% contract pass rate', 1),
  ('experience', 'Full-Stack Developer', 'Addis Civic Tech (Synthetic)', '2023 – 2025', 'Built public information portals, role-based admin panels, and automated PDF/Excel reporting tools.', '3 days → 20 min reports', 2),
  ('education', 'B.Sc. Software Engineering', 'AASTU (Synthetic Entry)', '2021 – 2026', 'Coursework in Software Component Design, Distributed Systems, Databases, and Verification.', '5th Year · SWEG5107', 3),
  ('skill', 'Component Architecture', 'OpenAPI · AsyncAPI · UML', 'Core', 'Provided/required interfaces, ball-and-socket modeling, loose coupling, and composition patterns.', '6 services', 4),
  ('skill', 'Platform & Delivery', 'Docker · GitHub Actions · Postgres', 'Core', 'Multi-stage Docker builds, docker-compose orchestration, automated CI test suites, Redis Pub/Sub.', '1-command run', 5),
  ('credential', 'Cloud Containers Foundations', 'Open Badge (Synthetic)', '2025', 'Hands-on verification of container packaging, networking, health checks, and CI pipelines.', 'Verified ID: SYN-2025-01', 6)
) AS v(category, title, organization, period, summary, highlight_metric, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM cv_entries);

INSERT INTO projects (title, role_label, summary, architecture_note, tech_stack, repo_url, live_url, featured, sort_order)
SELECT * FROM (VALUES
  ('Component Link Hub', 'Architecture & Core', 'Unified personal profile, curated link directory, RBAC admin area, event-driven contact alerts, and analytics export.', '6 containerized services · REST + Redis Pub/Sub', ARRAY['Next.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Docker'], 'https://github.com/example/p1-link-hub', 'http://localhost:3000', TRUE, 1),
  ('Transit Feed Aggregator', 'Data Pipeline', 'Ingests synthetic route schedules, normalizes records via schema adapters, and exposes a clean query API.', 'Adapter pattern · Scheduled ETL', ARRAY['Node.js', 'PostgreSQL', 'OpenAPI'], 'https://github.com/example/transit-feed', NULL, TRUE, 2),
  ('Open Report Engine', 'Reusable Component', 'Stateless reporting microservice that filters event logs and streams formatted PDF and Excel exports.', 'Strategy pattern · PDFKit + ExcelJS', ARRAY['TypeScript', 'Express', 'ExcelJS', 'PDFKit'], 'https://github.com/example/report-engine', NULL, TRUE, 3),
  ('Local Mail Relay Sandbox', 'DevOps Tooling', 'Containerized SMTP sink for testing event-driven email notifications safely with zero external credentials.', 'Mailpit SMTP · Event consumer', ARRAY['Docker', 'Nodemailer', 'Mailpit'], 'https://github.com/example/mail-sandbox', 'http://localhost:8025', FALSE, 4)
) AS v(title, role_label, summary, architecture_note, tech_stack, repo_url, live_url, featured, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM projects);

INSERT INTO links (title, url, category, description, icon_key, is_visible, sort_order, click_count)
SELECT * FROM (VALUES
  ('GitHub', 'https://github.com/example-dev', 'code', 'Open-source component repositories and CI workflows.', 'github', TRUE, 1, 0),
  ('LinkedIn', 'https://linkedin.com/in/example-dev', 'social', 'Career timeline, engineering notes, and network.', 'linkedin', TRUE, 2, 0),
  ('Portfolio Source', 'https://github.com/example/p1-link-hub', 'code', 'Architecture specs, OpenAPI contracts, and Docker setup.', 'globe', TRUE, 3, 0),
  ('Technical Notes', 'https://example.dev/notes', 'writing', 'Short essays on interfaces, contracts, and event-driven design.', 'book', TRUE, 4, 0),
  ('Resume (PDF)', 'https://example.dev/cv.pdf', 'career', 'Latest synthetic curriculum vitae and project list.', 'file', TRUE, 5, 0),
  ('Draft Showcase (Hidden)', 'https://example.dev/draft', 'archive', 'Unpublished draft link used to demonstrate hide/show admin control.', 'eye-off', FALSE, 6, 0)
) AS v(title, url, category, description, icon_key, is_visible, sort_order, click_count)
WHERE NOT EXISTS (SELECT 1 FROM links);

INSERT INTO link_click_events (link_id, link_title, country, device, referrer, clicked_at)
SELECT l.id, l.title, s.country, s.device, s.referrer, NOW() - (s.days_ago || ' days')::INTERVAL
FROM (VALUES
  ('GitHub', 'Ethiopia', 'desktop', 'direct', 1),
  ('GitHub', 'Germany', 'desktop', 'linkedin', 2),
  ('GitHub', 'United States', 'mobile', 'twitter', 3),
  ('GitHub', 'Ethiopia', 'mobile', 'direct', 5),
  ('GitHub', 'Kenya', 'desktop', 'github', 7),
  ('LinkedIn', 'Ethiopia', 'mobile', 'direct', 1),
  ('LinkedIn', 'United Kingdom', 'desktop', 'google', 2),
  ('LinkedIn', 'Canada', 'tablet', 'direct', 4),
  ('LinkedIn', 'Ethiopia', 'desktop', 'direct', 6),
  ('Portfolio Source', 'Ethiopia', 'desktop', 'github', 0),
  ('Portfolio Source', 'United States', 'desktop', 'direct', 1),
  ('Portfolio Source', 'Netherlands', 'mobile', 'linkedin', 3),
  ('Portfolio Source', 'Ethiopia', 'mobile', 'telegram', 4),
  ('Technical Notes', 'India', 'desktop', 'google', 2),
  ('Technical Notes', 'Ethiopia', 'desktop', 'direct', 5),
  ('Resume (PDF)', 'Ethiopia', 'desktop', 'linkedin', 0),
  ('Resume (PDF)', 'Germany', 'mobile', 'direct', 3),
  ('Resume (PDF)', 'United Kingdom', 'desktop', 'direct', 6)
) AS s(link_title, country, device, referrer, days_ago)
JOIN links l ON l.title = s.link_title
WHERE NOT EXISTS (SELECT 1 FROM link_click_events);

-- Keep links.click_count strictly in sync with actual link_click_events rows
UPDATE links l
SET click_count = COALESCE((
  SELECT COUNT(*) FROM link_click_events e WHERE e.link_id = l.id
), 0);

-- Safe idempotent upgrades for existing volumes
ALTER TABLE profile ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE profile ADD COLUMN IF NOT EXISTS show_tech_sphere BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE profile ADD COLUMN IF NOT EXISTS show_globe BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE cv_entries ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE;

INSERT INTO notifications (event_type, channel, recipient, subject, body, delivery_status)
SELECT * FROM (VALUES
  ('contact.submitted', 'in_app', 'owner@example.dev', 'Welcome to Link Hub', 'Synthetic seed notification: event-driven notification pipeline is online.', 'sent')
) AS v(event_type, channel, recipient, subject, body, delivery_status)
WHERE NOT EXISTS (SELECT 1 FROM notifications);

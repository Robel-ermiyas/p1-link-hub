export const API = {
  auth: process.env.NEXT_PUBLIC_AUTH_URL || 'http://localhost:4001',
  cms: process.env.NEXT_PUBLIC_CMS_URL || 'http://localhost:4002',
  links: process.env.NEXT_PUBLIC_LINKS_URL || 'http://localhost:4003',
  notify: process.env.NEXT_PUBLIC_NOTIFY_URL || 'http://localhost:4004',
  report: process.env.NEXT_PUBLIC_REPORT_URL || 'http://localhost:4005'
};

export interface Profile {
  full_name: string;
  headline: string;
  tagline: string;
  bio: string;
  location: string;
  email_public: string;
  availability_status: string;
  cv_url: string;
  avatar_url?: string | null;
  show_tech_sphere?: boolean;
  show_globe?: boolean;
}

export interface CvEntry {
  id: string;
  category: 'experience' | 'education' | 'skill' | 'credential';
  title: string;
  organization: string;
  period: string;
  summary: string;
  highlight_metric?: string | null;
  is_visible?: boolean;
  sort_order: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  role_label: string;
  summary: string;
  architecture_note: string;
  tech_stack: string[];
  repo_url?: string | null;
  live_url?: string | null;
  featured: boolean;
  is_visible?: boolean;
  sort_order?: number;
}

export interface LinkItem {
  id: string;
  title: string;
  url: string;
  category: string;
  description?: string;
  icon_key: string;
  is_visible: boolean;
  sort_order: number;
  click_count: number;
}

export interface NotificationItem {
  id: string;
  event_type: string;
  channel: string;
  recipient: string;
  subject: string;
  body: string;
  delivery_status: string;
  created_at: string;
}

export interface ReportSummary {
  total_clicks: number;
  by_link: { link_title: string; clicks: number }[];
  by_country: { country: string; clicks: number }[];
  by_device: { device: string; clicks: number }[];
  by_day: { day: string; clicks: number }[];
  events: {
    id: string;
    link_title: string;
    country: string;
    device: string;
    referrer: string;
    clicked_at: string;
  }[];
}

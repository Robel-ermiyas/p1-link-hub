'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bell,
  Briefcase,
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FolderGit2,
  Globe,
  Link2,
  LogOut,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  User,
  X
} from 'lucide-react';
import { API, CvEntry, LinkItem, NotificationItem, Profile, ProjectItem, ReportSummary } from '@/lib/api';
import { Monogram } from '@/components/Monogram';

interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: 'ADMIN' | 'VIEWER';
}

type TabKey = 'links' | 'projects' | 'experience' | 'profile' | 'reports' | 'notifications';

function ToggleSwitch({
  checked,
  disabled,
  onChange,
  label,
  description
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[6px] border border-hairline bg-obsidian/70 px-5 py-4">
      <div>
        <div className="font-serif text-lg text-ivory">{label}</div>
        <p className="text-xs text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
          checked ? 'border-gold bg-gold' : 'border-hairline bg-panel'
        } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full transition-transform ${
            checked ? 'translate-x-[22px] bg-obsidian' : 'translate-x-0.5 bg-muted'
          }`}
        />
      </button>
    </div>
  );
}

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tab, setTab] = useState<TabKey>('links');
  const [email, setEmail] = useState('admin@example.dev');
  const [password, setPassword] = useState('Admin123!');
  const [authError, setAuthError] = useState('');
  const [notice, setNotice] = useState('');

  const [links, setLinks] = useState<LinkItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [cvEntries, setCvEntries] = useState<CvEntry[]>([]);
  const [profile, setProfile] = useState<Profile>({
    full_name: '',
    headline: '',
    tagline: '',
    bio: '',
    location: '',
    email_public: '',
    availability_status: '',
    cv_url: '',
    avatar_url: null,
    show_tech_sphere: true,
    show_globe: true
  });
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [filters, setFilters] = useState({ country: 'all', device: 'all', startDate: '', endDate: '' });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [lastSeenNotif, setLastSeenNotif] = useState('');

  // Create forms
  const [newLink, setNewLink] = useState({ title: '', url: '', category: 'code', description: '' });
  const [newProject, setNewProject] = useState({
    title: '',
    role_label: '',
    summary: '',
    architecture_note: '',
    tech_stack: '',
    repo_url: '',
    featured: false
  });
  const [newCv, setNewCv] = useState({
    category: 'experience' as CvEntry['category'],
    title: '',
    organization: '',
    period: '',
    summary: '',
    highlight_metric: ''
  });

  // Inline Edit states
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [editingProject, setEditingProject] = useState<(ProjectItem & { tech_csv: string }) | null>(null);
  const [editingCv, setEditingCv] = useState<CvEntry | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = user?.role === 'ADMIN';
  const unreadCount = notifications.filter(
    (n) => !lastSeenNotif || new Date(n.created_at).getTime() > new Date(lastSeenNotif).getTime()
  ).length;

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  }, []);

  const markNotificationsRead = useCallback((list: NotificationItem[]) => {
    const latest = list.reduce((max, n) => {
      const ts = new Date(n.created_at).getTime();
      return ts > max ? ts : max;
    }, Date.now());
    const iso = new Date(latest).toISOString();
    setLastSeenNotif(iso);
    window.localStorage.setItem('linkhub_last_seen_notif', iso);
  }, []);

  const buildReportQuery = useCallback(() => {
    const qs = new URLSearchParams();
    if (filters.country !== 'all') qs.set('country', filters.country);
    if (filters.device !== 'all') qs.set('device', filters.device);
    if (filters.startDate) qs.set('startDate', filters.startDate);
    if (filters.endDate) qs.set('endDate', filters.endDate);
    return qs;
  }, [filters]);

  const loadDashboard = useCallback(async (jwt: string, liveOnly = false) => {
    const headers = { Authorization: `Bearer ${jwt}` };
    const qs = buildReportQuery().toString();
    const reportUrl = qs ? `${API.report}/api/reports/clicks?${qs}` : `${API.report}/api/reports/clicks`;

    if (liveOnly) {
      const [lnk, rep, notif] = await Promise.all([
        fetch(`${API.links}/api/links?includeHidden=true`, { headers, cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(reportUrl, { headers, cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API.notify}/api/notifications`, { headers, cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);
      if (Array.isArray(lnk)) setLinks(lnk);
      if (rep) setReport(rep);
      if (Array.isArray(notif)) setNotifications(notif);
      return;
    }

    const [lnk, prof, cv, proj, rep, notif] = await Promise.all([
      fetch(`${API.links}/api/links?includeHidden=true`, { headers, cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch(`${API.cms}/api/cms/profile`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`${API.cms}/api/cms/cv?includeHidden=true`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch(`${API.cms}/api/cms/projects?includeHidden=true`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch(reportUrl, { headers, cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`${API.notify}/api/notifications`, { headers, cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => [])
    ]);
    if (Array.isArray(lnk)) setLinks(lnk);
    if (prof) setProfile(prof);
    if (Array.isArray(cv)) setCvEntries(cv);
    if (Array.isArray(proj)) setProjects(proj);
    if (rep) setReport(rep);
    if (Array.isArray(notif)) setNotifications(notif);
  }, [buildReportQuery]);

  // Initial auth restore
  useEffect(() => {
    const savedSeen = window.localStorage.getItem('linkhub_last_seen_notif');
    if (savedSeen) setLastSeenNotif(savedSeen);
    const saved = window.localStorage.getItem('linkhub_token');
    if (!saved) return;
    fetch(`${API.auth}/api/auth/verify`, { headers: { Authorization: `Bearer ${saved}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setToken(saved);
          setUser(data.user);
          loadDashboard(saved, false);
        }
      })
      .catch(() => undefined);
  }, [loadDashboard]);

  // Live auto-sync every 5s (clicks, reports, notifications, badge) — no refresh needed!
  useEffect(() => {
    if (!token) return;
    const tick = () => {
      if (document.visibilityState === 'hidden') return;
      loadDashboard(token, true);
    };
    const timer = window.setInterval(tick, 5000);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
    };
  }, [token, loadDashboard]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch(`${API.auth}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login failed.');
        return;
      }
      window.localStorage.setItem('linkhub_token', data.token);
      setToken(data.token);
      setUser(data.user);
      loadDashboard(data.token, false);
    } catch {
      setAuthError('Auth service unavailable.');
    }
  }

  function handleLogout() {
    window.localStorage.removeItem('linkhub_token');
    setToken('');
    setUser(null);
  }

  // --- Links Actions ---
  async function handleAddLink(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`${API.links}/api/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...newLink, icon_key: newLink.category === 'code' ? 'github' : 'globe' })
    });
    if (res.ok) {
      setNewLink({ title: '', url: '', category: 'code', description: '' });
      flash('Link added.');
      loadDashboard(token, false);
    } else {
      flash('Could not add link.');
    }
  }

  async function handleSaveEditLink(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLink) return;
    const res = await fetch(`${API.links}/api/links/${editingLink.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(editingLink)
    });
    if (res.ok) {
      setEditingLink(null);
      flash('Link updated.');
      loadDashboard(token, false);
    } else {
      flash('Could not update link.');
    }
  }

  async function toggleLinkVisibility(item: LinkItem) {
    const res = await fetch(`${API.links}/api/links/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ is_visible: !item.is_visible })
    });
    if (res.ok) {
      flash(item.is_visible ? 'Link hidden from public site.' : 'Link visible on public site.');
      loadDashboard(token, false);
    }
  }

  async function moveLink(index: number, direction: -1 | 1) {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= links.length) return;
    const copy = [...links];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setLinks(copy);
    await fetch(`${API.links}/api/links/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ orderedIds: copy.map((l) => l.id) })
    });
    flash('Link order saved.');
  }

  async function deleteLink(id: string) {
    const res = await fetch(`${API.links}/api/links/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      flash('Link deleted.');
      loadDashboard(token, false);
    }
  }

  // --- Projects Actions ---
  async function handleAddProject(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`${API.cms}/api/cms/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...newProject, repo_url: newProject.repo_url.trim() || null })
    });
    if (res.ok) {
      setNewProject({ title: '', role_label: '', summary: '', architecture_note: '', tech_stack: '', repo_url: '', featured: false });
      flash('Project added.');
      loadDashboard(token, false);
    } else {
      flash('Could not add project.');
    }
  }

  async function handleSaveEditProject(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProject) return;
    const res = await fetch(`${API.cms}/api/cms/projects/${editingProject.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: editingProject.title,
        role_label: editingProject.role_label,
        summary: editingProject.summary,
        architecture_note: editingProject.architecture_note,
        tech_stack: editingProject.tech_csv,
        repo_url: editingProject.repo_url || null,
        featured: editingProject.featured,
        is_visible: editingProject.is_visible ?? true
      })
    });
    if (res.ok) {
      setEditingProject(null);
      flash('Project updated.');
      loadDashboard(token, false);
    } else {
      flash('Could not update project.');
    }
  }

  async function toggleProjectVisibility(proj: ProjectItem) {
    const next = !(proj.is_visible ?? true);
    const res = await fetch(`${API.cms}/api/cms/projects/${proj.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ is_visible: next })
    });
    if (res.ok) {
      flash(next ? 'Project visible on public site.' : 'Project hidden from public site.');
      loadDashboard(token, false);
    }
  }

  async function moveProject(index: number, direction: -1 | 1) {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setProjects(copy);
    await fetch(`${API.cms}/api/cms/projects/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ orderedIds: copy.map((p) => p.id) })
    });
    flash('Project order saved.');
  }

  async function deleteProject(id: string) {
    const res = await fetch(`${API.cms}/api/cms/projects/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      flash('Project deleted.');
      loadDashboard(token, false);
    }
  }

  // --- Experience / CV Actions ---
  async function handleAddCv(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`${API.cms}/api/cms/cv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...newCv, highlight_metric: newCv.highlight_metric.trim() || null })
    });
    if (res.ok) {
      setNewCv({ category: 'experience', title: '', organization: '', period: '', summary: '', highlight_metric: '' });
      flash('Experience entry added.');
      loadDashboard(token, false);
    } else {
      flash('Could not add experience entry.');
    }
  }

  async function handleSaveEditCv(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCv) return;
    const res = await fetch(`${API.cms}/api/cms/cv/${editingCv.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(editingCv)
    });
    if (res.ok) {
      setEditingCv(null);
      flash('Experience entry updated.');
      loadDashboard(token, false);
    } else {
      flash('Could not update experience entry.');
    }
  }

  async function toggleCvVisibility(entry: CvEntry) {
    const next = !(entry.is_visible ?? true);
    const res = await fetch(`${API.cms}/api/cms/cv/${entry.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ is_visible: next })
    });
    if (res.ok) {
      flash(next ? 'Entry visible on public site.' : 'Entry hidden from public site.');
      loadDashboard(token, false);
    }
  }

  async function moveCv(index: number, direction: -1 | 1) {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= cvEntries.length) return;
    const copy = [...cvEntries];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setCvEntries(copy);
    await fetch(`${API.cms}/api/cms/cv/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ orderedIds: copy.map((c) => c.id) })
    });
    flash('Experience order saved.');
  }

  async function deleteCv(id: string) {
    const res = await fetch(`${API.cms}/api/cms/cv/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      flash('Experience entry deleted.');
      loadDashboard(token, false);
    }
  }

  // --- Profile, Photo & Appearance Toggles ---
  async function saveProfilePatch(patch: Partial<Profile>, successMsg: string) {
    const nextProfile = { ...profile, ...patch };
    setProfile(nextProfile);
    const res = await fetch(`${API.cms}/api/cms/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(patch)
    });
    if (res.ok) {
      setProfile(await res.json());
      flash(successMsg);
    } else {
      flash('Could not save profile change.');
    }
  }

  function handleAvatarFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = 480;
        const h = 600;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const targetRatio = w / h;
        const srcRatio = img.width / img.height;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        saveProfilePatch({ avatar_url: dataUrl }, 'Profile photo updated.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function downloadExport(format: 'pdf' | 'xlsx' | 'csv') {
    const qs = buildReportQuery();
    qs.set('format', format);
    const res = await fetch(`${API.report}/api/reports/clicks/export?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      flash('Export failed.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `link-click-report.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const initials = (profile.full_name || 'AT')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // --- Sign In Screen ---
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-md rounded-[6px] border border-hairline bg-panel/90 p-9 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          <div className="mb-7 flex items-center gap-4">
            <Monogram initials="AT" size={48} />
            <div>
              <h1 className="font-serif text-3xl leading-none text-ivory">Owner Console</h1>
              <p className="mt-1.5 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-gold">
                Private Studio · Sign In
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block font-mono text-[0.65rem] uppercase tracking-wider text-muted">Email</label>
              <input className="field-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[0.65rem] uppercase tracking-wider text-muted">Password</label>
              <input className="field-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button type="submit" className="gold-btn w-full py-2.5 text-sm">Sign In</button>
          </form>

          <div className="mt-6 space-y-1.5 border-t border-hairline pt-4 font-mono text-[0.66rem] text-muted">
            <div className="text-gold">Demo credentials:</div>
            <button type="button" onClick={() => { setEmail('admin@example.dev'); setPassword('Admin123!'); }} className="block transition-colors hover:text-ivory">
              ADMIN → admin@example.dev / Admin123!
            </button>
            <button type="button" onClick={() => { setEmail('viewer@example.dev'); setPassword('Viewer123!'); }} className="block transition-colors hover:text-ivory">
              VIEWER → viewer@example.dev / Viewer123!
            </button>
          </div>

          <Link href="/" className="mt-6 inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-gold">
            <ArrowLeft className="h-3.5 w-3.5" /> Return to public site
          </Link>
        </div>
      </div>
    );
  }

  const navItems: { key: TabKey; idx: string; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'links', idx: '01', label: 'Links', icon: <Link2 className="h-4 w-4" /> },
    { key: 'projects', idx: '02', label: 'Projects', icon: <FolderGit2 className="h-4 w-4" /> },
    { key: 'experience', idx: '03', label: 'Experience', icon: <Briefcase className="h-4 w-4" /> },
    { key: 'profile', idx: '04', label: 'Profile & Visuals', icon: <User className="h-4 w-4" /> },
    { key: 'reports', idx: '05', label: 'Reports & Export', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { key: 'notifications', idx: '06', label: 'Notifications', icon: <Bell className="h-4 w-4" />, badge: unreadCount }
  ];

  const activeNav = navItems.find((i) => i.key === tab)!;

  return (
    <div className="min-h-screen bg-obsidian lg:grid lg:grid-cols-[260px_1fr]">
      {/* Editorial Left Sidebar */}
      <aside className="flex flex-col border-b border-hairline bg-[#14110d] lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 border-b border-hairline px-6 py-5">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.full_name} className="h-10 w-10 rounded-full border border-gold/60 object-cover" />
          ) : (
            <Monogram initials={initials} size={40} />
          )}
          <div className="min-w-0">
            <div className="truncate font-serif text-lg leading-tight text-ivory">Studio</div>
            <div className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-gold">
              Role · {user.role}
            </div>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:gap-1 lg:p-4">
          {navItems.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  if (item.key === 'notifications') markNotificationsRead(notifications);
                }}
                className={`flex shrink-0 items-center justify-between gap-3 rounded-[4px] border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-gold/45 bg-panel text-ivory'
                    : 'border-transparent text-muted hover:bg-panel/60 hover:text-ivory'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className={active ? 'text-gold' : 'text-muted/70'}>{item.icon}</span>
                  <span className="font-mono text-[0.65rem] text-gold/70">{item.idx}</span>
                  <span className="text-sm">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold px-1.5 font-mono text-[0.65rem] font-bold text-obsidian">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center justify-between gap-2 border-t border-hairline px-4 py-4">
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 font-mono text-[0.68rem] uppercase tracking-wider text-muted transition-colors hover:text-gold">
            <ExternalLink className="h-3.5 w-3.5" /> Public Site
          </Link>
          <button onClick={handleLogout} className="inline-flex items-center gap-1.5 font-mono text-[0.68rem] uppercase tracking-wider text-muted transition-colors hover:text-ivory">
            <LogOut className="h-3.5 w-3.5" /> Exit
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline bg-obsidian/90 px-6 py-5 backdrop-blur-md md:px-10">
          <div>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-gold">
              {activeNav.idx} · {activeNav.label}
            </p>
            <h1 className="mt-1 font-serif text-3xl text-ivory">
              {tab === 'links' && 'Manage Links'}
              {tab === 'projects' && 'Manage Projects'}
              {tab === 'experience' && 'Manage Experience & CV'}
              {tab === 'profile' && 'Profile, Photo & Visuals'}
              {tab === 'reports' && 'Analytics & Export'}
              {tab === 'notifications' && 'In-App Notifications'}
            </h1>
          </div>
        </header>

        <main className="space-y-8 px-6 py-8 md:px-10">
          {!isAdmin && (
            <div className="rounded-[4px] border border-gold/45 bg-panel px-4 py-3 text-xs text-gold">
              Signed in as <strong>VIEWER</strong> (read-only). You can inspect and export reports &amp; notifications; editing requires <strong>ADMIN</strong>.
            </div>
          )}

          {notice && (
            <div className="inline-flex items-center gap-2 rounded-[4px] border border-gold bg-gold/10 px-4 py-2 text-xs text-gold">
              <Check className="h-3.5 w-3.5" /> {notice}
            </div>
          )}

          {/* Top Editorial KPI Strip */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <div className="rounded-[6px] border border-hairline bg-panel/75 p-5">
              <div className="font-mono text-[0.64rem] uppercase tracking-[0.16em] text-muted">Links</div>
              <div className="mt-2 font-serif text-4xl leading-none text-ivory">
                {links.filter((l) => l.is_visible).length}
                <span className="ml-1.5 font-mono text-xs text-muted">/ {links.length} live</span>
              </div>
            </div>
            <div className="rounded-[6px] border border-hairline bg-panel/75 p-5">
              <div className="font-mono text-[0.64rem] uppercase tracking-[0.16em] text-muted">Projects</div>
              <div className="mt-2 font-serif text-4xl leading-none text-ivory">
                {projects.filter((p) => p.is_visible !== false).length}
                <span className="ml-1.5 font-mono text-xs text-muted">/ {projects.length} live</span>
              </div>
            </div>
            <div className="rounded-[6px] border border-hairline bg-panel/75 p-5">
              <div className="font-mono text-[0.64rem] uppercase tracking-[0.16em] text-muted">Experience</div>
              <div className="mt-2 font-serif text-4xl leading-none text-ivory">
                {cvEntries.filter((c) => c.is_visible !== false).length}
                <span className="ml-1.5 font-mono text-xs text-muted">/ {cvEntries.length} live</span>
              </div>
            </div>
            <div className="rounded-[6px] border border-hairline bg-panel/75 p-5">
              <div className="font-mono text-[0.64rem] uppercase tracking-[0.16em] text-muted">Total Clicks</div>
              <div className="mt-2 font-serif text-4xl leading-none text-gold">{report?.total_clicks ?? 0}</div>
            </div>
          </div>

          {/* 01 · LINKS */}
          {tab === 'links' && (
            <div className="space-y-5">
              {isAdmin && (
                <form onSubmit={handleAddLink} className="grid gap-3 rounded-[6px] border border-hairline bg-panel/70 p-5 md:grid-cols-[1fr_1.2fr_1fr_auto]">
                  <input className="field-input" placeholder="Link title" value={newLink.title} onChange={(e) => setNewLink({ ...newLink, title: e.target.value })} required />
                  <input className="field-input" placeholder="https://..." value={newLink.url} onChange={(e) => setNewLink({ ...newLink, url: e.target.value })} required />
                  <input className="field-input" placeholder="Short description" value={newLink.description} onChange={(e) => setNewLink({ ...newLink, description: e.target.value })} />
                  <button type="submit" className="gold-btn inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm">
                    <Plus className="h-4 w-4" /> Add
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {links.map((item, idx) => (
                  <div key={item.id} className="rounded-[6px] border border-hairline bg-panel/75 p-4 transition-colors hover:border-gold/40">
                    {editingLink?.id === item.id ? (
                      <form onSubmit={handleSaveEditLink} className="space-y-3">
                        <div className="grid gap-3 md:grid-cols-3">
                          <input className="field-input" value={editingLink.title} onChange={(e) => setEditingLink({ ...editingLink, title: e.target.value })} required />
                          <input className="field-input" value={editingLink.url} onChange={(e) => setEditingLink({ ...editingLink, url: e.target.value })} required />
                          <input className="field-input" value={editingLink.category} onChange={(e) => setEditingLink({ ...editingLink, category: e.target.value })} />
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <input className="field-input flex-1" value={editingLink.description || ''} onChange={(e) => setEditingLink({ ...editingLink, description: e.target.value })} placeholder="Description" />
                          <button type="submit" className="gold-btn px-4 py-2 text-xs uppercase tracking-wider">Save</button>
                          <button type="button" onClick={() => setEditingLink(null)} className="ghost-btn px-4 py-2 text-xs uppercase tracking-wider">Cancel</button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-xs text-gold">{String(idx + 1).padStart(2, '0')}</span>
                            <span className="font-serif text-xl text-ivory">{item.title}</span>
                            {!item.is_visible && (
                              <span className="rounded border border-hairline px-2 py-0.5 font-mono text-[0.6rem] uppercase text-muted">Hidden</span>
                            )}
                          </div>
                          <div className="mt-1 font-mono text-xs text-muted">{item.url} · <span className="text-gold">{item.click_count} clicks</span></div>
                        </div>
                        {isAdmin && (
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => moveLink(idx, -1)} className="ghost-btn p-2" title="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                            <button onClick={() => moveLink(idx, 1)} className="ghost-btn p-2" title="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                            <button onClick={() => setEditingLink(item)} className="ghost-btn p-2" title="Edit link"><Pencil className="h-3.5 w-3.5" /></button>
                            <button onClick={() => toggleLinkVisibility(item)} className="ghost-btn p-2" title="Hide / Show">
                              {item.is_visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-gold" />}
                            </button>
                            <button onClick={() => deleteLink(item.id)} className="ghost-btn p-2 hover:border-red-400 hover:text-red-400" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 02 · PROJECTS (Full Add / Edit / Hide / Reorder / Delete) */}
          {tab === 'projects' && (
            <div className="space-y-5">
              {isAdmin && (
                <form onSubmit={handleAddProject} className="space-y-3 rounded-[6px] border border-hairline bg-panel/70 p-5">
                  <div className="grid gap-3 md:grid-cols-3">
                    <input className="field-input" placeholder="Project title" value={newProject.title} onChange={(e) => setNewProject({ ...newProject, title: e.target.value })} required />
                    <input className="field-input" placeholder="Role / Category" value={newProject.role_label} onChange={(e) => setNewProject({ ...newProject, role_label: e.target.value })} />
                    <input className="field-input" placeholder="Repository URL (optional)" value={newProject.repo_url} onChange={(e) => setNewProject({ ...newProject, repo_url: e.target.value })} />
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <input className="field-input" placeholder="Summary" value={newProject.summary} onChange={(e) => setNewProject({ ...newProject, summary: e.target.value })} required />
                    <input className="field-input" placeholder="Architecture note" value={newProject.architecture_note} onChange={(e) => setNewProject({ ...newProject, architecture_note: e.target.value })} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input className="field-input flex-1 min-w-[200px]" placeholder="Tech stack (comma-separated)" value={newProject.tech_stack} onChange={(e) => setNewProject({ ...newProject, tech_stack: e.target.value })} />
                    <label className="inline-flex items-center gap-2 font-mono text-xs text-muted">
                      <input type="checkbox" checked={newProject.featured} onChange={(e) => setNewProject({ ...newProject, featured: e.target.checked })} />
                      Featured
                    </label>
                    <button type="submit" className="gold-btn inline-flex items-center gap-1.5 px-4 py-2 text-sm">
                      <Plus className="h-4 w-4" /> Add Project
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2.5">
                {projects.map((proj, idx) => {
                  const isVis = proj.is_visible !== false;
                  return (
                    <div key={proj.id} className="rounded-[6px] border border-hairline bg-panel/75 p-4 transition-colors hover:border-gold/40">
                      {editingProject?.id === proj.id ? (
                        <form onSubmit={handleSaveEditProject} className="space-y-3">
                          <div className="grid gap-3 md:grid-cols-3">
                            <input className="field-input" value={editingProject.title} onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })} required />
                            <input className="field-input" value={editingProject.role_label} onChange={(e) => setEditingProject({ ...editingProject, role_label: e.target.value })} />
                            <input className="field-input" value={editingProject.repo_url || ''} onChange={(e) => setEditingProject({ ...editingProject, repo_url: e.target.value })} placeholder="Repo URL" />
                          </div>
                          <div className="grid gap-3 md:grid-cols-2">
                            <textarea className="field-input min-h-[70px]" value={editingProject.summary} onChange={(e) => setEditingProject({ ...editingProject, summary: e.target.value })} required />
                            <div className="space-y-2">
                              <input className="field-input" value={editingProject.architecture_note} onChange={(e) => setEditingProject({ ...editingProject, architecture_note: e.target.value })} placeholder="Architecture note" />
                              <input className="field-input" value={editingProject.tech_csv} onChange={(e) => setEditingProject({ ...editingProject, tech_csv: e.target.value })} placeholder="Tech stack (comma-separated)" />
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <label className="inline-flex items-center gap-2 font-mono text-xs text-muted">
                              <input type="checkbox" checked={editingProject.featured} onChange={(e) => setEditingProject({ ...editingProject, featured: e.target.checked })} />
                              Featured
                            </label>
                            <div className="flex gap-2">
                              <button type="submit" className="gold-btn px-4 py-2 text-xs uppercase tracking-wider">Save</button>
                              <button type="button" onClick={() => setEditingProject(null)} className="ghost-btn px-4 py-2 text-xs uppercase tracking-wider">Cancel</button>
                            </div>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="max-w-2xl">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-xs text-gold">{String(idx + 1).padStart(2, '0')}</span>
                              <span className="font-serif text-xl text-ivory">{proj.title}</span>
                              <span className="font-mono text-[0.65rem] uppercase text-gold/80">{proj.role_label}</span>
                              {!isVis && <span className="rounded border border-hairline px-2 py-0.5 font-mono text-[0.6rem] uppercase text-muted">Hidden</span>}
                            </div>
                            <p className="mt-1 text-xs text-muted">{proj.summary}</p>
                            <div className="mt-1 font-mono text-[0.66rem] text-muted/75">{(proj.tech_stack || []).join(' · ')}</div>
                          </div>
                          {isAdmin && (
                            <div className="flex items-center gap-1.5">
                              <button onClick={() => moveProject(idx, -1)} className="ghost-btn p-2" title="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                              <button onClick={() => moveProject(idx, 1)} className="ghost-btn p-2" title="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                              <button onClick={() => setEditingProject({ ...proj, tech_csv: (proj.tech_stack || []).join(', ') })} className="ghost-btn p-2" title="Edit project"><Pencil className="h-3.5 w-3.5" /></button>
                              <button onClick={() => toggleProjectVisibility(proj)} className="ghost-btn p-2" title="Hide / Show">
                                {isVis ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-gold" />}
                              </button>
                              <button onClick={() => deleteProject(proj.id)} className="ghost-btn p-2 hover:border-red-400 hover:text-red-400" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 03 · EXPERIENCE / CV (Full Add / Edit / Hide / Reorder / Delete) */}
          {tab === 'experience' && (
            <div className="space-y-5">
              {isAdmin && (
                <form onSubmit={handleAddCv} className="space-y-3 rounded-[6px] border border-hairline bg-panel/70 p-5">
                  <div className="grid gap-3 md:grid-cols-4">
                    <select className="field-input" value={newCv.category} onChange={(e) => setNewCv({ ...newCv, category: e.target.value as CvEntry['category'] })}>
                      <option value="experience">Experience</option>
                      <option value="education">Education</option>
                      <option value="skill">Skill</option>
                      <option value="credential">Credential</option>
                    </select>
                    <input className="field-input" placeholder="Role / Title" value={newCv.title} onChange={(e) => setNewCv({ ...newCv, title: e.target.value })} required />
                    <input className="field-input" placeholder="Organization" value={newCv.organization} onChange={(e) => setNewCv({ ...newCv, organization: e.target.value })} required />
                    <input className="field-input" placeholder="Period (e.g. 2025 – Present)" value={newCv.period} onChange={(e) => setNewCv({ ...newCv, period: e.target.value })} required />
                  </div>
                  <div className="grid gap-3 md:grid-cols-[1fr_220px_auto]">
                    <input className="field-input" placeholder="Summary" value={newCv.summary} onChange={(e) => setNewCv({ ...newCv, summary: e.target.value })} required />
                    <input className="field-input" placeholder="Highlight metric (optional)" value={newCv.highlight_metric} onChange={(e) => setNewCv({ ...newCv, highlight_metric: e.target.value })} />
                    <button type="submit" className="gold-btn inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm">
                      <Plus className="h-4 w-4" /> Add
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2.5">
                {cvEntries.map((entry, idx) => {
                  const isVis = entry.is_visible !== false;
                  return (
                    <div key={entry.id} className="rounded-[6px] border border-hairline bg-panel/75 p-4 transition-colors hover:border-gold/40">
                      {editingCv?.id === entry.id ? (
                        <form onSubmit={handleSaveEditCv} className="space-y-3">
                          <div className="grid gap-3 md:grid-cols-4">
                            <select className="field-input" value={editingCv.category} onChange={(e) => setEditingCv({ ...editingCv, category: e.target.value as CvEntry['category'] })}>
                              <option value="experience">Experience</option>
                              <option value="education">Education</option>
                              <option value="skill">Skill</option>
                              <option value="credential">Credential</option>
                            </select>
                            <input className="field-input" value={editingCv.title} onChange={(e) => setEditingCv({ ...editingCv, title: e.target.value })} required />
                            <input className="field-input" value={editingCv.organization} onChange={(e) => setEditingCv({ ...editingCv, organization: e.target.value })} required />
                            <input className="field-input" value={editingCv.period} onChange={(e) => setEditingCv({ ...editingCv, period: e.target.value })} required />
                          </div>
                          <div className="grid gap-3 md:grid-cols-[1fr_220px_auto]">
                            <input className="field-input" value={editingCv.summary} onChange={(e) => setEditingCv({ ...editingCv, summary: e.target.value })} required />
                            <input className="field-input" value={editingCv.highlight_metric || ''} onChange={(e) => setEditingCv({ ...editingCv, highlight_metric: e.target.value })} placeholder="Highlight metric" />
                            <div className="flex gap-2">
                              <button type="submit" className="gold-btn px-4 py-2 text-xs uppercase tracking-wider">Save</button>
                              <button type="button" onClick={() => setEditingCv(null)} className="ghost-btn px-4 py-2 text-xs uppercase tracking-wider">Cancel</button>
                            </div>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="max-w-2xl">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-xs text-gold">{String(idx + 1).padStart(2, '0')}</span>
                              <span className="font-serif text-xl text-ivory">{entry.organization}</span>
                              <span className="rounded border border-hairline px-2 py-0.5 font-mono text-[0.6rem] uppercase text-gold">{entry.category}</span>
                              {!isVis && <span className="rounded border border-hairline px-2 py-0.5 font-mono text-[0.6rem] uppercase text-muted">Hidden</span>}
                            </div>
                            <div className="mt-0.5 font-mono text-xs text-muted">{entry.title} · {entry.period}</div>
                            <p className="mt-1 text-xs text-muted/90">{entry.summary}</p>
                          </div>
                          {isAdmin && (
                            <div className="flex items-center gap-1.5">
                              <button onClick={() => moveCv(idx, -1)} className="ghost-btn p-2" title="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                              <button onClick={() => moveCv(idx, 1)} className="ghost-btn p-2" title="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                              <button onClick={() => setEditingCv(entry)} className="ghost-btn p-2" title="Edit entry"><Pencil className="h-3.5 w-3.5" /></button>
                              <button onClick={() => toggleCvVisibility(entry)} className="ghost-btn p-2" title="Hide / Show">
                                {isVis ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-gold" />}
                              </button>
                              <button onClick={() => deleteCv(entry.id)} className="ghost-btn p-2 hover:border-red-400 hover:text-red-400" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 04 · PROFILE, PHOTO & APPEARANCE TOGGLES */}
          {tab === 'profile' && (
            <div className="grid gap-8 xl:grid-cols-[1.15fr_0.85fr]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveProfilePatch(profile, 'Profile saved.');
                }}
                className="space-y-4 rounded-[6px] border border-hairline bg-panel/75 p-6"
              >
                <h2 className="font-serif text-2xl text-ivory">Identity &amp; Copy</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[0.64rem] uppercase text-muted">Full Name</label>
                    <input className="field-input" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} disabled={!isAdmin} />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[0.64rem] uppercase text-muted">Location</label>
                    <input className="field-input" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} disabled={!isAdmin} />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[0.64rem] uppercase text-muted">Hero Headline</label>
                  <input className="field-input" value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} disabled={!isAdmin} />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[0.64rem] uppercase text-muted">Hero Tagline</label>
                  <input className="field-input" value={profile.tagline} onChange={(e) => setProfile({ ...profile, tagline: e.target.value })} disabled={!isAdmin} />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[0.64rem] uppercase text-muted">Public Email</label>
                  <input className="field-input" value={profile.email_public} onChange={(e) => setProfile({ ...profile, email_public: e.target.value })} disabled={!isAdmin} />
                </div>
                {isAdmin && <button type="submit" className="gold-btn px-5 py-2.5 text-sm">Save Profile Changes</button>}
              </form>

              <div className="space-y-6">
                {/* Profile Photo Control */}
                <div className="space-y-4 rounded-[6px] border border-hairline bg-panel/75 p-6">
                  <h2 className="font-serif text-2xl text-ivory">Profile Photo</h2>
                  <div className="flex items-center gap-5">
                    {profile.avatar_url ? (
                      <img src={profile.avatar_url} alt="Avatar preview" className="h-24 w-[76px] rounded-[4px] border border-gold/70 object-cover" />
                    ) : (
                      <Monogram initials={initials} size={76} />
                    )}
                    <div className="flex flex-wrap gap-2">
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarFile} />
                      {isAdmin && (
                        <>
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="gold-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider">
                            <Upload className="h-3.5 w-3.5" /> Upload
                          </button>
                          {profile.avatar_url && (
                            <button type="button" onClick={() => saveProfilePatch({ avatar_url: null }, 'Profile photo removed.')} className="ghost-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider hover:border-red-400 hover:text-red-400">
                              <X className="h-3.5 w-3.5" /> Remove
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-muted">
                    Uploaded images are auto-cropped to 4:5 portrait (480×600). Removing falls back to your gold monogram.
                  </p>
                </div>

                {/* Interactive Visual Toggles */}
                <div className="space-y-3 rounded-[6px] border border-hairline bg-panel/75 p-6">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-gold" />
                    <h2 className="font-serif text-2xl text-ivory">Public Visuals</h2>
                  </div>
                  <ToggleSwitch
                    checked={profile.show_tech_sphere !== false}
                    disabled={!isAdmin}
                    onChange={(next) => saveProfilePatch({ show_tech_sphere: next }, next ? '3D Tech Sphere enabled.' : '3D Tech Sphere hidden.')}
                    label="3D Tech Stack Sphere"
                    description="Interactive rotating cloud of tech icons in the hero section."
                  />
                  <ToggleSwitch
                    checked={profile.show_globe !== false}
                    disabled={!isAdmin}
                    onChange={(next) => saveProfilePatch({ show_globe: next }, next ? '3D Globe enabled.' : '3D Globe hidden.')}
                    label="3D Planetary Globe"
                    description="Animated background globe inside the Experience timeline."
                  />
                  <div className="flex items-center gap-2 pt-1 font-mono text-[0.65rem] text-muted">
                    <Globe className="h-3.5 w-3.5 text-gold" /> Changes sync to the public site within 5 seconds automatically.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 05 · REPORTS & EXPORT */}
          {tab === 'reports' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-[6px] border border-hairline bg-panel/75 p-5">
                <div className="flex flex-wrap gap-3">
                  <div>
                    <label className="mb-1 block font-mono text-[0.64rem] uppercase text-muted">Country</label>
                    <select className="field-input" value={filters.country} onChange={(e) => setFilters({ ...filters, country: e.target.value })}>
                      <option value="all">All countries</option>
                      <option value="Ethiopia">Ethiopia</option>
                      <option value="Germany">Germany</option>
                      <option value="United States">United States</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="Kenya">Kenya</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[0.64rem] uppercase text-muted">Device</label>
                    <select className="field-input" value={filters.device} onChange={(e) => setFilters({ ...filters, device: e.target.value })}>
                      <option value="all">All devices</option>
                      <option value="desktop">Desktop</option>
                      <option value="mobile">Mobile</option>
                      <option value="tablet">Tablet</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[0.64rem] uppercase text-muted">From</label>
                    <input type="date" className="field-input" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
                  </div>
                  <button type="button" onClick={() => loadDashboard(token, true)} className="ghost-btn self-end px-4 py-2 text-xs uppercase tracking-wider">
                    Apply
                  </button>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => downloadExport('pdf')} className="gold-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider">
                    <FileText className="h-3.5 w-3.5" /> PDF
                  </button>
                  <button type="button" onClick={() => downloadExport('xlsx')} className="ghost-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider">
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
                  </button>
                  <button type="button" onClick={() => downloadExport('csv')} className="ghost-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider">
                    <Download className="h-3.5 w-3.5" /> CSV
                  </button>
                </div>
              </div>

              {report && (
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="rounded-[6px] border border-hairline bg-panel/75 p-5">
                    <div className="font-mono text-[0.64rem] uppercase text-muted">Filtered Clicks</div>
                    <div className="mt-2 font-serif text-4xl text-gold">{report.total_clicks}</div>
                  </div>
                  <div className="rounded-[6px] border border-hairline bg-panel/75 p-5">
                    <div className="font-mono text-[0.64rem] uppercase text-muted">By Link</div>
                    <ul className="mt-2 space-y-1 text-xs">
                      {report.by_link.map((i) => (
                        <li key={i.link_title} className="flex justify-between gap-2">
                          <span className="truncate text-ivory">{i.link_title}</span>
                          <span className="font-mono text-gold">{i.clicks}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-[6px] border border-hairline bg-panel/75 p-5">
                    <div className="font-mono text-[0.64rem] uppercase text-muted">By Country</div>
                    <ul className="mt-2 space-y-1 text-xs">
                      {report.by_country.map((i) => (
                        <li key={i.country} className="flex justify-between gap-2">
                          <span className="text-ivory">{i.country}</span>
                          <span className="font-mono text-gold">{i.clicks}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-[6px] border border-hairline bg-panel/75 p-5">
                    <div className="font-mono text-[0.64rem] uppercase text-muted">By Device</div>
                    <ul className="mt-2 space-y-1 text-xs">
                      {report.by_device.map((i) => (
                        <li key={i.device} className="flex justify-between gap-2">
                          <span className="capitalize text-ivory">{i.device}</span>
                          <span className="font-mono text-gold">{i.clicks}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto rounded-[6px] border border-hairline bg-panel/75 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-serif text-xl text-ivory">Recent Click Events</h2>
                  <Download className="h-4 w-4 text-muted" />
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-hairline font-mono uppercase text-muted">
                    <tr>
                      <th className="py-2">Date</th>
                      <th className="py-2">Link</th>
                      <th className="py-2">Country</th>
                      <th className="py-2">Device</th>
                      <th className="py-2">Referrer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report?.events || []).slice(0, 20).map((ev) => (
                      <tr key={ev.id} className="border-b border-hairline/40">
                        <td className="py-2 font-mono text-muted">{new Date(ev.clicked_at).toISOString().slice(0, 10)}</td>
                        <td className="py-2 text-ivory">{ev.link_title}</td>
                        <td className="py-2 text-muted">{ev.country}</td>
                        <td className="py-2 capitalize text-muted">{ev.device}</td>
                        <td className="py-2 font-mono text-gold">{ev.referrer}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 06 · NOTIFICATIONS */}
          {tab === 'notifications' && (
            <div className="space-y-3">
              {notifications.length === 0 ? (
                <div className="rounded-[6px] border border-hairline bg-panel/75 p-8 text-sm text-muted">
                  No notifications yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="rounded-[6px] border border-hairline bg-panel/75 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Bell className="h-4 w-4 text-gold" />
                        <span className="font-serif text-xl text-ivory">{n.subject}</span>
                      </div>
                      <span className="rounded border border-hairline bg-obsidian px-2.5 py-0.5 font-mono text-[0.64rem] uppercase text-gold">
                        {n.channel} · {n.delivery_status}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-xs text-muted">{n.body}</p>
                    <div className="mt-2 font-mono text-[0.65rem] text-muted/75">
                      {n.event_type} → {n.recipient} · {new Date(n.created_at).toISOString().slice(0, 19).replace('T', ' ')}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

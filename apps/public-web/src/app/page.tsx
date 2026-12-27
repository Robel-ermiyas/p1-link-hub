'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  Github,
  Globe,
  Linkedin,
  Link2,
  Lock,
  Mail,
  MapPin,
  Send,
  X
} from 'lucide-react';
import { API, CvEntry, LinkItem, Profile, ProjectItem } from '@/lib/api';
import { Monogram } from '@/components/Monogram';
import { ParticleBackground } from '@/components/ParticleBackground';
import { TechIconCloud } from '@/components/TechIconCloud';
import { GlobeCanvas } from '@/components/GlobeCanvas';

const FALLBACK_PROFILE: Profile = {
  full_name: 'Abel Tadesse',
  headline: 'From raw contracts to systems you can trust.',
  tagline: 'Software engineer building modular web systems, clean APIs, and distributed platforms.',
  bio: '',
  location: 'Addis Ababa, Ethiopia',
  email_public: 'hello@example.dev',
  availability_status: '',
  cv_url: '#experience',
  avatar_url: null,
  show_tech_sphere: true,
  show_globe: true
};

function LinkIcon({ iconKey }: { iconKey: string }) {
  switch (iconKey) {
    case 'github': return <Github className="h-4 w-4 text-gold" />;
    case 'linkedin': return <Linkedin className="h-4 w-4 text-gold" />;
    case 'globe': return <Globe className="h-4 w-4 text-gold" />;
    case 'book': return <BookOpen className="h-4 w-4 text-gold" />;
    case 'file': return <FileText className="h-4 w-4 text-gold" />;
    default: return <Link2 className="h-4 w-4 text-gold" />;
  }
}

export default function HomePage() {
  const [profile, setProfile] = useState<Profile>(FALLBACK_PROFILE);
  const [cvEntries, setCvEntries] = useState<CvEntry[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [activeRoleIdx, setActiveRoleIdx] = useState<number>(0);

  const [form, setForm] = useState({ sender_name: '', sender_email: '', subject: '', message: '' });
  const [contactState, setContactState] = useState<{ status: 'idle' | 'sending' | 'ok' | 'err'; msg: string }>({
    status: 'idle',
    msg: ''
  });

  useEffect(() => {
    let active = true;
    const fetchAll = () => {
      if (document.visibilityState === 'hidden') return;
      Promise.all([
        fetch(`${API.cms}/api/cms/profile`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API.cms}/api/cms/cv`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API.cms}/api/cms/projects`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API.links}/api/links`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]).then(([prof, cv, proj, lnk]) => {
        if (!active) return;
        if (prof) setProfile(prof);
        if (Array.isArray(cv)) setCvEntries(cv);
        if (Array.isArray(proj)) setProjects(proj);
        if (Array.isArray(lnk)) setLinks(lnk);
      });
    };

    fetchAll();
    const timer = window.setInterval(fetchAll, 5000);
    window.addEventListener('focus', fetchAll);
    document.addEventListener('visibilitychange', fetchAll);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', fetchAll);
      document.removeEventListener('visibilitychange', fetchAll);
    };
  }, []);

  // Close project drawer on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  async function handleLinkClick(item: LinkItem) {
    const device = window.innerWidth < 640 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop';
    try {
      await fetch(`${API.links}/api/links/${item.id}/click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country: 'Ethiopia', device, referrer: 'link_hub_ui' })
      });
    } catch {
      // Non-blocking analytics
    }
    window.open(item.url, '_blank', 'noopener,noreferrer');
  }

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setContactState({ status: 'sending', msg: '' });
    try {
      const res = await fetch(`${API.notify}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setContactState({ status: 'err', msg: err.errors?.join(', ') || err.error || 'Could not send message.' });
        return;
      }
      setForm({ sender_name: '', sender_email: '', subject: '', message: '' });
      setContactState({ status: 'ok', msg: 'Message sent — I will get back to you soon.' });
    } catch {
      setContactState({ status: 'err', msg: 'Unable to send right now. Please try again.' });
    }
  }

  function handlePlateMove(e: React.MouseEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }

  const initials = profile.full_name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const activeCv = cvEntries[activeRoleIdx] || cvEntries[0];
  const showSphere = profile.show_tech_sphere !== false;
  const showGlobe = profile.show_globe !== false;

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip">
      <ParticleBackground />

      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-20 border-b border-hairline bg-obsidian/90 backdrop-blur-md">
        <div className="wrap flex h-[68px] items-center gap-6">
          <a href="#top" className="mr-auto flex items-center gap-3.5 no-underline">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                className="h-[42px] w-[42px] rounded-full border border-gold/60 object-cover"
              />
            ) : (
              <Monogram initials={initials} size={42} />
            )}
            <div className="leading-tight">
              <div className="font-serif text-[1.12rem] text-ivory">{profile.full_name}</div>
              <div className="font-sans text-[0.62rem] font-medium uppercase tracking-[0.2em] text-gold">
                Software Engineer
              </div>
            </div>
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {[
              ['01', 'Links', '#links'],
              ['02', 'Projects', '#projects'],
              ['03', 'Experience', '#experience']
            ].map(([idx, label, href]) => (
              <a
                key={href}
                href={href}
                className="flex items-baseline gap-2 px-3 py-2 text-[0.73rem] font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-ivory"
              >
                <span className="font-mono text-[0.62rem] text-gold/70">{idx}</span>
                <span>{label}</span>
              </a>
            ))}
            <a
              href="#contact"
              className="gold-btn ml-3 inline-flex items-center gap-1.5 px-4 py-2 text-[0.72rem] uppercase tracking-[0.14em]"
            >
              <span>Contact</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </nav>

          <a href="#contact" className="gold-btn px-3 py-1.5 text-xs uppercase tracking-wider md:hidden">
            Contact
          </a>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero — Clean, Minimal Copy + Optional 3D Tech Icon Sphere */}
        <section className="border-b border-hairline py-14 md:py-20">
          <div className={`wrap grid items-center gap-10 ${showSphere ? 'lg:grid-cols-[1.08fr_0.92fr]' : 'max-w-3xl text-center justify-items-center'}`}>
            <div className={showSphere ? '' : 'flex flex-col items-center'}>
              <p className="mb-4 inline-flex items-center gap-2 font-mono text-[0.72rem] uppercase tracking-[0.18em] text-gold">
                <MapPin className="h-3.5 w-3.5" />
                <span>{profile.location}</span>
              </p>
              <h1 className="font-serif text-4xl leading-[1.06] tracking-[-0.02em] text-ivory sm:text-5xl md:text-[3.9rem]">
                {profile.headline}
              </h1>
              <p className="mt-6 max-w-lg text-[1.08rem] leading-relaxed text-muted">
                {profile.tagline}
              </p>
              <div className={`mt-8 flex flex-wrap items-center gap-4 ${showSphere ? '' : 'justify-center'}`}>
                <a href="#links" className="gold-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm">
                  Explore Links <ArrowUpRight className="h-4 w-4" />
                </a>
                <a href="#projects" className="ghost-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm">
                  Selected Work
                </a>
              </div>
            </div>

            {showSphere && (
              <div className="flex justify-center lg:justify-end">
                <TechIconCloud />
              </div>
            )}
          </div>
        </section>

        {/* Editorial About + 4:5 Portrait Frame */}
        <section id="about" className="border-b border-hairline py-20">
          <div className="wrap grid items-center gap-12 md:grid-cols-[290px_1fr] lg:gap-16">
            <figure className="relative mx-auto w-[260px] sm:w-[290px]">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[4px] border border-hairline bg-panel">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-center justify-center bg-panel">
                    <svg viewBox="0 0 320 400" className="absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
                      <g fill="none" stroke="#e0a95a" strokeWidth="1">
                        <circle cx="160" cy="200" r="56" opacity="0.7" />
                        <circle cx="160" cy="200" r="96" opacity="0.45" />
                        <circle cx="160" cy="200" r="138" opacity="0.25" />
                        <path d="M160 40v320M20 200h280" opacity="0.2" />
                      </g>
                    </svg>
                    <span className="relative font-serif text-5xl tracking-widest text-gold">
                      {initials}
                    </span>
                  </div>
                )}
                {/* Gold editorial corner brackets */}
                <span aria-hidden="true" className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 border-l border-t border-gold/80" />
                <span aria-hidden="true" className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 border-r border-t border-gold/80" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b border-l border-gold/80" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b border-r border-gold/80" />
              </div>
            </figure>

            <div>
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-gold">About</p>
              <h2 className="mt-2 font-serif text-4xl text-ivory md:text-[3rem]">
                {profile.full_name}
              </h2>
              <p className="mt-5 max-w-2xl text-[1.04rem] leading-relaxed text-muted">
                {profile.bio || profile.tagline}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-hairline pt-5 text-xs text-muted">
                <span className="inline-flex items-center gap-2 font-mono">
                  <MapPin className="h-3.5 w-3.5 text-gold" />
                  {profile.location}
                </span>
                <a href={`mailto:${profile.email_public}`} className="inline-flex items-center gap-2 font-mono text-ivory/90 transition-colors hover:text-gold">
                  <Mail className="h-3.5 w-3.5 text-gold" />
                  {profile.email_public}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 01 · Link Hub */}
        <section id="links" className="border-b border-hairline py-20">
          <div className="wrap">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-gold">01 · Links</p>
                <h2 className="mt-2 font-serif text-3xl text-ivory md:text-4xl">Everything under one roof.</h2>
              </div>
            </div>

            {links.length === 0 ? (
              <div className="card-panel p-8 text-sm text-muted">No links published yet.</div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {links.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleLinkClick(item)}
                    className="group flex items-start justify-between gap-4 rounded-[6px] border border-hairline bg-panel/75 p-5 text-left backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/65 hover:shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded border border-hairline bg-obsidian">
                        <LinkIcon iconKey={item.icon_key} />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[0.65rem] text-gold/70">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-serif text-xl text-ivory transition-colors group-hover:text-gold">
                            {item.title}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted">{item.description || item.url}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 02 · Projects — Portfolio Plates + Slide-out Drawer */}
        <section id="projects" className="relative border-b border-hairline py-24">
          <div className="wrap">
            <div className="mb-12 grid items-baseline gap-6 md:grid-cols-[1.2fr_0.8fr]">
              <div>
                <p className="mb-3 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-gold">02 · Projects</p>
                <h2 className="font-serif text-4xl leading-[1.06] tracking-[-0.02em] text-ivory md:text-[3.2rem]">
                  Several systems, in production shape.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-muted md:justify-self-end">
                Select a plate to open its architecture notes, stack, and source link.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {projects.map((proj, idx) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setSelectedProject(proj)}
                  onMouseMove={handlePlateMove}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-[6px] border border-hairline bg-panel/80 p-8 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/65 hover:shadow-[0_18px_42px_rgba(0,0,0,0.55),0_0_28px_rgba(224,169,90,0.12)]"
                >
                  {/* Radial hover spotlight matching reference/portfolio */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background:
                        'radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(224,169,90,0.14), transparent 70%)'
                    }}
                  />

                  <div className="relative z-10 w-full">
                    <div className="mb-6 flex items-baseline justify-between gap-4">
                      <span className="font-serif text-[2.3rem] leading-none text-gold transition-all group-hover:drop-shadow-[0_0_16px_rgba(224,169,90,0.45)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono text-[0.72rem] uppercase tracking-[0.12em] text-muted">
                        {proj.role_label}
                      </span>
                    </div>

                    <h3 className="font-serif text-[1.68rem] leading-[1.2] text-ivory">
                      {proj.title}
                    </h3>
                    <p className="mt-3 text-[0.94rem] leading-relaxed text-muted">
                      {proj.summary}
                    </p>
                  </div>

                  <div className="relative z-10 mt-8 flex w-full items-center justify-between gap-4 border-t border-hairline pt-4">
                    <span className="font-serif text-sm italic text-gold">
                      {proj.architecture_note}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-ivory transition-colors group-hover:text-gold">
                      Inspect <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 03 · Experience — Optional 3D Rotating Globe + Sticky Timeline */}
        <section id="experience" className="relative border-b border-hairline py-24">
          {showGlobe && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="sticky top-0 flex h-screen w-full items-center justify-center opacity-85">
                <GlobeCanvas />
              </div>
            </div>
          )}

          <div className="wrap relative z-10">
            <div className="mb-16 grid items-end gap-6 md:grid-cols-[1.2fr_0.8fr]">
              <div>
                <p className="mb-3 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-gold">03 · Experience</p>
                <h2 className="font-serif text-4xl leading-[1.04] tracking-[-0.025em] text-ivory md:text-[3.4rem]">
                  Experience &amp; background.
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-muted md:justify-self-end">
                Based in {profile.location}, building systems with clean contracts and reliable pipelines.
              </p>
            </div>

            <div className="grid gap-12 lg:grid-cols-[280px_1fr]">
              {/* Sticky left active card */}
              <aside className="lg:sticky lg:top-28 lg:self-start">
                <div className="mb-5 font-mono text-[0.68rem] uppercase tracking-[0.24em] text-gold/85">
                  {String(activeRoleIdx + 1).padStart(2, '0')} / {String(Math.max(1, cvEntries.length)).padStart(2, '0')}
                </div>
                <div className="font-serif text-5xl leading-none text-ivory md:text-6xl">
                  {(activeCv?.period || '2026').split('–')[0].trim()}
                </div>
                <div className="my-6 h-px w-12 bg-gold/75" />
                <h3 className="font-serif text-2xl leading-snug text-ivory">
                  {activeCv?.organization || profile.full_name}
                </h3>
                <p className="mt-2 text-sm text-muted">
                  {activeCv?.title || 'Software Engineer'}
                </p>
              </aside>

              {/* Scrolling glass timeline */}
              <div className="relative space-y-7 border-l border-muted/15 pl-8 md:pl-12">
                {cvEntries.map((entry, idx) => {
                  const isAct = idx === activeRoleIdx;
                  return (
                    <article
                      key={entry.id}
                      onMouseEnter={() => setActiveRoleIdx(idx)}
                      onFocus={() => setActiveRoleIdx(idx)}
                      className={`relative rounded-[2px] border p-7 backdrop-blur-xl transition-all duration-500 md:p-10 ${
                        isAct
                          ? 'border-muted/25 bg-obsidian/80 opacity-100'
                          : 'border-muted/10 bg-obsidian/55 opacity-55 hover:opacity-95'
                      }`}
                    >
                      {/* Glowing top gold sweep */}
                      <span
                        aria-hidden="true"
                        className={`absolute -top-px -left-px h-px bg-gold transition-all duration-700 ${
                          isAct ? 'w-24' : 'w-0'
                        }`}
                      />
                      {/* Timeline marker dot */}
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[38px] top-10 h-[11px] w-[11px] rounded-full border md:-left-[54px] ${
                          isAct
                            ? 'border-gold bg-gold shadow-[0_0_0_5px_rgba(224,169,90,0.14)]'
                            : 'border-muted/40 bg-obsidian'
                        }`}
                      />

                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h3 className="font-serif text-2xl leading-tight text-ivory md:text-[2rem]">
                            {entry.organization}
                          </h3>
                          <p className="mt-1.5 text-sm text-muted">
                            {entry.title}
                          </p>
                        </div>
                        <span className="pt-1 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted">
                          {entry.period}
                        </span>
                      </div>

                      {entry.highlight_metric && (
                        <div className="mt-6">
                          <div className="font-serif text-3xl italic leading-none text-gold md:text-[2.2rem]">
                            {entry.highlight_metric}
                          </div>
                        </div>
                      )}

                      <p className="mt-5 text-[0.95rem] leading-relaxed text-[#d6cdc0]">
                        {entry.summary}
                      </p>

                      <div className="mt-6 border-t border-hairline/70 pt-4 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-muted">
                        {entry.category}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 04 · Contact */}
        <section id="contact" className="py-24">
          <div className="wrap grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-gold">04 · Contact</p>
              <h2 className="mt-2 font-serif text-3xl text-ivory md:text-4xl">Let&apos;s talk.</h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                Questions, collaborations, or project inquiries — send a message below.
              </p>
              <div className="mt-6 space-y-2 text-sm text-muted">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-gold" />
                  <a href={`mailto:${profile.email_public}`} className="text-ivory hover:text-gold">
                    {profile.email_public}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gold" />
                  <span>{profile.location}</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleContactSubmit} className="card-panel space-y-4 bg-panel/80 p-6 backdrop-blur-md">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[0.68rem] uppercase tracking-wider text-muted">Name</label>
                  <input className="field-input" required value={form.sender_name} onChange={(e) => setForm({ ...form, sender_name: e.target.value })} placeholder="Your name" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[0.68rem] uppercase tracking-wider text-muted">Email</label>
                  <input className="field-input" type="email" required value={form.sender_email} onChange={(e) => setForm({ ...form, sender_email: e.target.value })} placeholder="you@example.com" />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[0.68rem] uppercase tracking-wider text-muted">Subject</label>
                <input className="field-input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject" />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[0.68rem] uppercase tracking-wider text-muted">Message</label>
                <textarea className="field-input min-h-[110px]" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Write a message..." />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="submit" disabled={contactState.status === 'sending'} className="gold-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm">
                  <Send className="h-4 w-4" />
                  {contactState.status === 'sending' ? 'Sending...' : 'Send Message'}
                </button>
                {contactState.msg && (
                  <p className={`text-xs ${contactState.status === 'ok' ? 'text-gold' : 'text-red-400'}`}>
                    {contactState.msg}
                  </p>
                )}
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* Slide-out Project Inspection Drawer */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          onClick={() => setSelectedProject(null)}
        >
          <aside
            className="flex h-full w-full max-w-[540px] flex-col border-l border-hairline bg-[#1a1612] shadow-[-20px_0_50px_rgba(0,0,0,0.7)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-hairline px-8 py-6">
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-gold">
                {selectedProject.role_label}
              </span>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close drawer"
                className="ghost-btn grid h-9 w-9 place-items-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto px-8 py-8">
              <h2 className="font-serif text-4xl leading-tight text-ivory">
                {selectedProject.title}
              </h2>
              <p className="text-[0.98rem] leading-relaxed text-[#d6cdc0]">
                {selectedProject.summary}
              </p>
              <div className="rounded border border-hairline bg-obsidian/80 p-5">
                <div className="mb-1.5 font-mono text-[0.66rem] uppercase tracking-[0.16em] text-gold">
                  Architecture
                </div>
                <p className="font-serif text-lg italic text-ivory">
                  {selectedProject.architecture_note}
                </p>
              </div>
              <div>
                <div className="mb-3 font-mono text-[0.66rem] uppercase tracking-[0.16em] text-muted">
                  Stack
                </div>
                <div className="flex flex-wrap gap-2">
                  {(selectedProject.tech_stack || []).map((t) => (
                    <span
                      key={t}
                      className="rounded border border-hairline bg-obsidian px-3 py-1 font-mono text-xs text-ivory/90"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-hairline px-8 py-5">
              {selectedProject.repo_url ? (
                <a
                  href={selectedProject.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="gold-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm"
                >
                  View Source <ArrowUpRight className="h-4 w-4" />
                </a>
              ) : (
                <span className="font-mono text-xs text-muted">Private / demo build</span>
              )}
              <button type="button" onClick={() => setSelectedProject(null)} className="ghost-btn px-4 py-2 text-xs uppercase tracking-wider">
                Close
              </button>
            </div>
          </aside>
        </div>
      )}

      <footer className="relative z-10 border-t border-hairline py-8">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-3">
            <Monogram initials={initials} size={30} />
            <span>© {new Date().getFullYear()} {profile.full_name} · {profile.location}</span>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 font-mono text-[0.68rem] uppercase tracking-wider text-muted/60 transition-colors hover:text-gold"
            title="Owner sign in"
          >
            <Lock className="h-3 w-3" />
            <span>Owner</span>
          </Link>
        </div>
      </footer>
    </div>
  );
}

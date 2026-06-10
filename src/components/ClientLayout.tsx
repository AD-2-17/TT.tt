'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid, Zap, BarChart3, Users, BookOpen,
  Bell, Settings, X, Search,
} from 'lucide-react';
import { getSettings, setSettings, seedDemoData, UserSettings } from '@/lib/store';
import { cn } from '@/lib/utils';
import StarsBackground from './StarsBackground';

/* ─── Nav items ─────────────────────────────── */
const NAV_ITEMS = [
  { href: '/',         icon: LayoutGrid,  label: 'Today'    },
  { href: '/tasks',    icon: Zap,         label: 'Tasks'    },
  { href: '/backlog',  icon: BookOpen,    label: 'Backlog'  },
  { href: '/progress', icon: BarChart3,   label: 'Progress' },
  { href: '/rewards',  icon: Users,       label: 'Rewards'  },
];

/* ─── Top-nav tab labels ─────────────────────── */
const TOP_TABS = [
  { href: '/',         label: 'Focus'     },
  { href: '/tasks',    label: 'Tasks'     },
  { href: '/backlog',  label: 'Backlog'   },
  { href: '/progress', label: 'Analytics' },
  { href: '/rewards',  label: 'Rewards'   },
];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settings, setLocalSettings] = useState<UserSettings | null>(null);

  useEffect(() => {
    seedDemoData();
    setLocalSettings(getSettings());
  }, []);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (settings) {
      setSettings(settings);
      setIsSettingsOpen(false);
    }
  };

  /* Focus mode — no chrome at all */
  const isFocusMode = pathname === '/focus';
  if (isFocusMode) {
    return (
      <AnimatePresence mode="wait">
        <motion.main
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full min-h-screen bg-[#09090b]"
        >
          {children}
        </motion.main>
      </AnimatePresence>
    );
  }

  const activeTab = TOP_TABS.find((t) => t.href === pathname);

  return (
    <div className="min-h-screen relative z-0" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <StarsBackground />

      {/* ── Desktop Sidebar ───────────────────── */}
      <aside
        className="hidden md:flex flex-col items-center py-8 fixed left-0 top-0 bottom-0 z-50"
        style={{
          width: 'var(--sidebar-width)',
          background: 'var(--bg-card)',
          borderRight: '1px solid var(--border-color)',
        }}
      >
        {/* Logo */}
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center mb-10 shrink-0 select-none font-bold text-white text-base tracking-tighter"
          style={{ background: 'var(--gradient-primary)' }}
        >
          A
        </div>

        {/* Icon nav */}
        <nav className="flex flex-col gap-1 w-full px-2 flex-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={cn(
                  'h-11 w-full rounded-xl flex items-center justify-center transition-all group relative',
                  isActive
                    ? 'text-white'
                    : 'text-[var(--text-muted)] hover:text-white hover:bg-[rgba(255,255,255,0.04)]',
                )}
                style={isActive ? { background: 'rgba(139,92,246,0.15)' } : {}}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                    style={{ background: 'var(--accent-purple)' }}
                  />
                )}
                <item.icon size={19} strokeWidth={isActive ? 2.5 : 1.8} />

                {/* Tooltip */}
                <span className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-lg"
                  style={{ background: 'var(--bg-card-hover)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Settings + Aura Systems */}
        <div className="flex flex-col items-center gap-3 mt-auto px-2 w-full">
          <button
            onClick={() => setIsSettingsOpen(true)}
            title="Settings"
            className="h-11 w-full rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-[rgba(255,255,255,0.04)] transition-all"
          >
            <Settings size={19} strokeWidth={1.8} />
          </button>
          <span
            className="text-[9px] font-black tracking-widest uppercase select-none"
            style={{ color: 'var(--accent-purple)', letterSpacing: '0.12em' }}
          >
            AURA
          </span>
        </div>
      </aside>

      {/* ── Top Nav Bar ───────────────────────── */}
      <header
        className="hidden md:flex items-center justify-between fixed top-0 right-0 z-40 px-8"
        style={{
          left: 'var(--sidebar-width)',
          height: 'var(--topbar-height)',
          background: 'rgba(9,9,11,0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        {/* Tabs */}
        <nav className="flex items-center gap-1">
          {TOP_TABS.map((tab) => {
            const isActive = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-semibold transition-all',
                  isActive
                    ? 'text-white'
                    : 'text-[var(--text-muted)] hover:text-white',
                )}
                style={isActive ? { background: 'rgba(139,92,246,0.12)', color: 'var(--accent-purple-light)' } : {}}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-[rgba(255,255,255,0.04)] transition-all">
            <Search size={17} />
          </button>
          <button className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-[rgba(255,255,255,0.04)] transition-all">
            <Bell size={17} />
          </button>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-[rgba(255,255,255,0.04)] transition-all"
          >
            <Settings size={17} />
          </button>
          {/* Avatar */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white select-none"
            style={{ background: 'var(--gradient-primary)' }}
          >
            U
          </div>
        </div>
      </header>

      {/* ── Main Content ─────────────────────── */}
      <main
        className="min-h-screen pb-[80px] md:pb-0"
        style={{
          marginLeft: 'var(--sidebar-width)',
          paddingTop: 'var(--topbar-height)',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            style={{
              maxWidth: 'var(--content-max-width)',
              width: '100%',
              marginLeft: 'auto',
              marginRight: 'auto',
              paddingLeft: '24px',
              paddingRight: '24px',
              paddingTop: '40px',
              paddingBottom: '40px',
            }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Footer ────────────────────────────── */}
      <footer
        className="hidden md:flex items-center justify-between px-10 py-5"
        style={{
          marginLeft: 'var(--sidebar-width)',
          borderTop: '1px solid var(--border-color)',
          background: 'var(--bg-card)',
        }}
      >
        <span className="text-xs font-black tracking-widest uppercase" style={{ color: 'var(--accent-purple)' }}>
          Aura Systems
        </span>
        <div className="flex items-center gap-5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {['Privacy', 'Terms', 'Support', 'API'].map((l, i, a) => (
            <React.Fragment key={l}>
              <a href="#" className="hover:text-white transition-colors">{l}</a>
              {i < a.length - 1 && <span className="opacity-30">|</span>}
            </React.Fragment>
          ))}
        </div>
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          © 2024 Aura Systems. Precision Engineered.
        </span>
      </footer>

      {/* ── Mobile Bottom Nav ─────────────────── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 h-[72px] flex items-center justify-around px-2 z-40"
        style={{
          background: 'rgba(19,19,24,0.95)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid var(--border-color)',
        }}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 p-2 rounded-xl transition-all',
                isActive ? 'text-[var(--accent-purple-light)]' : 'text-[var(--text-muted)]',
              )}
            >
              <item.icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
              <span className="text-[9px] font-semibold uppercase tracking-wider">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* ── Settings Modal ────────────────────── */}
      <AnimatePresence>
        {isSettingsOpen && settings && (
          <div className="modal-overlay z-[100]">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.2 }}
              className="modal-content relative z-[101]"
            >
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="absolute top-6 right-6 text-[var(--text-muted)] hover:text-white transition-colors"
              >
                <X size={22} />
              </button>

              <h2 className="text-2xl font-bold mb-1 text-white" style={{ fontFamily: 'var(--font-display)' }}>
                Settings
              </h2>
              <p className="text-sm mb-7" style={{ color: 'var(--text-muted)' }}>Configure your workspace preferences.</p>

              <form onSubmit={handleSaveSettings} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Gemini API Key
                  </label>
                  <input
                    type="password"
                    value={settings.geminiApiKey}
                    onChange={(e) => setLocalSettings({ ...settings, geminiApiKey: e.target.value })}
                    placeholder="AI features need this (optional)"
                  />
                  <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>Used for smart scheduling, daily briefing, and backlog recovery plan.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                    OpenAI API Key (Fallback)
                  </label>
                  <input
                    type="password"
                    value={settings.openaiApiKey}
                    onChange={(e) => setLocalSettings({ ...settings, openaiApiKey: e.target.value })}
                    placeholder="sk-..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Daily Study Target (Hours)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="16"
                    value={settings.dailyStudyTarget}
                    onChange={(e) => setLocalSettings({ ...settings, dailyStudyTarget: parseInt(e.target.value) || 8 })}
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3">
                  <button type="button" onClick={() => setIsSettingsOpen(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

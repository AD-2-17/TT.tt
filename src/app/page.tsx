'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Sparkles, Play, CheckCircle2, Zap, TrendingUp, Star } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from 'recharts';
import {
  getTasksByDate,
  getProfile,
  getTodayAnalytics,
  getAnalytics,
  Task,
  UserProfile,
  DailyAnalytics,
} from '@/lib/store';
import { getDailyBriefing } from '@/lib/ai';
import { getGreeting, cn } from '@/lib/utils';

export default function TodayPage() {
  const [tasks,          setTasks]          = useState<Task[]>([]);
  const [profile,        setProfile]        = useState<UserProfile | null>(null);
  const [todayAnalytics, setTodayAnalytics] = useState<DailyAnalytics | null>(null);
  const [briefing,       setBriefing]       = useState<string>('');
  const [momentumRange,  setMomentumRange]  = useState<'7d' | '30d' | '90d'>('30d');
  const [mounted,        setMounted]        = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setTasks(getTasksByDate(today));
    setProfile(getProfile());
    setTodayAnalytics(getTodayAnalytics());
    getDailyBriefing().then(setBriefing).catch(console.error);
    setMounted(true);
  }, []);

  if (!mounted || !profile || !todayAnalytics) return null;

  const pendingTasks = tasks.filter((t) => t.status === 'pending');
  const nextTask = pendingTasks.sort((a, b) => {
    if (!a.scheduledTime) return 1;
    if (!b.scheduledTime) return -1;
    return a.scheduledTime.localeCompare(b.scheduledTime);
  })[0];

  const completionPct = todayAnalytics.tasksTotal > 0
    ? Math.round((todayAnalytics.tasksCompleted / todayAnalytics.tasksTotal) * 100)
    : 0;

  const highEnergyCount = pendingTasks.filter((t) => t.energyLevel === 'high').length;
  let energyText = 'Low';
  let energyColor = '#34d399';
  if (highEnergyCount > 2) { energyText = 'High';   energyColor = '#f87171'; }
  else if (highEnergyCount > 0 || pendingTasks.length > 3) { energyText = 'Medium'; energyColor = '#fbbf24'; }

  const getMomentumData = () => {
    const all = getAnalytics();
    const sorted = [...all].sort((a, b) => a.date.localeCompare(b.date));
    if (momentumRange === '7d')  return sorted.slice(-7);
    if (momentumRange === '30d') return sorted.slice(-30);
    return sorted.slice(-90);
  };

  const container = {
    hidden: { opacity: 0 },
    show:   { opacity: 1, transition: { staggerChildren: 0.08 } },
  };
  const item = {
    hidden: { opacity: 0, y: 16 },
    show:   { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 280, damping: 22 } },
  };

  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  return (
    <div className="w-full min-h-screen flex flex-col">
      {/* Centered narrow column */}
      <div
        className="flex-1 flex flex-col mx-auto px-6 py-10"
        style={{ maxWidth: 'var(--content-max-width)', width: '100%' }}
      >
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="flex flex-col gap-6"
        >
          {/* ── Greeting ─────────────────────────── */}
          <motion.section variants={item} className="text-center">
            <h1
              className="text-gradient mb-1"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.4rem, 6vw, 3.5rem)',
                fontWeight: 500,
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
              }}
            >
              {getGreeting()}
            </h1>
            <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              {dateStr}
            </p>
          </motion.section>

          {/* ── Current Focus Card ───────────────── */}
          <motion.section
            variants={item}
            className="relative overflow-hidden rounded-2xl flex flex-col items-center text-center gap-5 p-8"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            {/* Subtle purple glow behind */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'radial-gradient(ellipse at 50% 120%, rgba(139,92,246,0.08) 0%, transparent 70%)',
              }}
            />

            {nextTask ? (
              <div className="relative z-10 flex flex-col items-center gap-4 w-full">
                <span className="badge badge-purple">{nextTask.category || 'Study'}</span>
                <h2
                  className="text-white font-bold"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 'clamp(1.4rem, 4vw, 2rem)',
                    letterSpacing: '-0.01em',
                    lineHeight: 1.2,
                  }}
                >
                  {nextTask.title}
                </h2>
                {nextTask.scheduledTime && (
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    Next session starts in {nextTask.scheduledTime}
                  </p>
                )}
                <Link href={`/focus?taskId=${nextTask.id}`}>
                  <button
                    className="btn-primary flex items-center gap-2 mt-2 px-10 py-3.5 rounded-full text-sm"
                    style={{ borderRadius: '9999px' }}
                  >
                    <Play fill="currentColor" size={14} className="translate-x-[1px]" />
                    START FOCUS
                  </button>
                </Link>
              </div>
            ) : (
              <div className="relative z-10 py-8 flex flex-col items-center gap-4">
                <CheckCircle2 size={40} className="text-emerald-500 opacity-60" />
                <h3
                  className="text-xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  All Caught Up!
                </h3>
                <p className="text-sm max-w-xs" style={{ color: 'var(--text-muted)' }}>
                  No tasks scheduled for today. Have a peaceful day.
                </p>
                <Link href="/tasks">
                  <button className="btn-secondary px-6 py-2.5 rounded-full text-sm mt-1" style={{ borderRadius: '9999px' }}>
                    Plan Tasks
                  </button>
                </Link>
              </div>
            )}
          </motion.section>

          {/* ── AI Insight ───────────────────────── */}
          <motion.section variants={item} className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Sparkles size={14} style={{ color: 'var(--accent-purple)' }} />
              <span
                className="text-xs font-bold tracking-widest uppercase"
                style={{ color: 'var(--accent-purple)' }}
              >
                AI Insight
              </span>
            </div>
            <div
              className="rounded-xl p-5 text-sm leading-relaxed"
              style={{
                background: 'var(--surface-container-low)',
                border: '1px solid var(--border-color)',
                color: 'var(--on-surface-variant)',
              }}
            >
              {briefing || (
                <>
                  {pendingTasks.length} tasks waiting.
                  {nextTask && (
                    <> Start with <strong className="text-white font-semibold">{nextTask.title}</strong>.</>
                  )}{' '}
                  {profile.currentStreak}-day streak. Don&apos;t break it.
                </>
              )}
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold"
                style={{ background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}>
                <Zap size={10} fill="currentColor" />
                {profile.currentStreak} DAY STREAK ACTIVE
              </div>
            </div>
          </motion.section>

          {/* ── 2×2 Stat Grid ────────────────────── */}
          <motion.section variants={item} className="grid grid-cols-2 gap-3">
            {/* Streak */}
            <div
              className="rounded-xl p-5 flex flex-col gap-2 cursor-default group transition-all"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color-hover)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-card)'; }}
            >
              <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>Streak</span>
              <div className="flex items-center gap-2">
                <span className="text-2xl">🔥</span>
                <span
                  className="font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', letterSpacing: '-0.02em' }}
                >
                  {profile.currentStreak} Days
                </span>
              </div>
            </div>

            {/* Energy */}
            <div
              className="rounded-xl p-5 flex flex-col gap-2 cursor-default transition-all"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color-hover)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-card)'; }}
            >
              <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>Energy Level Required</span>
              <div className="flex items-center gap-2">
                <span className="text-2xl">⚡</span>
                <span
                  className="font-bold"
                  style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', letterSpacing: '-0.02em', color: energyColor }}
                >
                  {energyText}
                </span>
              </div>
            </div>

            {/* Daily Progress */}
            <div
              className="rounded-xl p-5 flex flex-col gap-2 cursor-default transition-all"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color-hover)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-card)'; }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>Daily Progress</span>
                <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>{completionPct}%</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp size={20} className="text-blue-400 shrink-0" />
                <span
                  className="font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', letterSpacing: '-0.02em' }}
                >
                  {todayAnalytics.tasksCompleted}/{todayAnalytics.tasksTotal} Tasks
                </span>
              </div>
              {/* Progress bar */}
              <div className="w-full h-1 rounded-full overflow-hidden mt-1" style={{ background: 'var(--surface-container-highest)' }}>
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${completionPct}%`,
                    background: 'linear-gradient(90deg, var(--accent-purple) 0%, var(--accent-blue) 100%)',
                  }}
                />
              </div>
            </div>

            {/* XP */}
            <div
              className="rounded-xl p-5 flex flex-col gap-2 cursor-default transition-all"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color-hover)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-card)'; }}
            >
              <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>Level {profile.level} • {profile.rank}</span>
              <div className="flex items-center gap-2">
                <Star size={20} className="text-purple-400 shrink-0" />
                <span
                  className="font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', letterSpacing: '-0.02em' }}
                >
                  {profile.xp.toLocaleString()} XP
                </span>
              </div>
            </div>
          </motion.section>

          {/* ── Momentum Chart ────────────────────── */}
          <motion.section
            variants={item}
            className="rounded-xl p-6 flex flex-col gap-5"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>
                Momentum
              </span>
              <div className="flex gap-1.5">
                {(['7d', '30d', '90d'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setMomentumRange(r)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs font-bold transition-all',
                      momentumRange === r
                        ? 'text-[var(--accent-purple-light)]'
                        : 'text-[var(--text-muted)] hover:text-white',
                    )}
                    style={
                      momentumRange === r
                        ? { background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.2)' }
                        : {}
                    }
                  >
                    {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : '90 Days'}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={getMomentumData()} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="momentumGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    stroke="var(--text-muted)"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    dy={6}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-card-hover)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: 'var(--accent-purple-light)', fontWeight: 600 }}
                    labelStyle={{ color: 'var(--text-muted)', fontSize: '11px' }}
                    labelFormatter={(l, items) =>
                      items[0]?.payload
                        ? new Date(items[0].payload.date).toLocaleDateString(undefined, {
                            weekday: 'short', month: 'short', day: 'numeric',
                          })
                        : l
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="momentumScore"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#momentumGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.section>
        </motion.div>
      </div>
    </div>
  );
}

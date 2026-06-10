'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Dumbbell, Target, RefreshCw, PenTool, Lightbulb } from 'lucide-react';
import { getProfile, getXPProgress, UserProfile } from '@/lib/store';
import { RANK_COLORS, RANKS, cn } from '@/lib/utils';

export default function RewardsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setProfile(getProfile());
    setMounted(true);
  }, []);

  if (!mounted || !profile) return null;

  const progress = getXPProgress(profile);
  const currentRankIndex = RANKS.indexOf(profile.rank);

  const categories = [
    { key: 'academics', label: 'Academics', icon: BookOpen, color: '#3b82f6' },
    { key: 'fitness', label: 'Fitness', icon: Dumbbell, color: '#10b981' },
    { key: 'discipline', label: 'Discipline', icon: Target, color: '#ef4444' },
    { key: 'consistency', label: 'Consistency', icon: RefreshCw, color: '#f59e0b' },
    { key: 'creation', label: 'Creation', icon: PenTool, color: '#ec4899' },
    { key: 'knowledge', label: 'Knowledge', icon: Lightbulb, color: '#8b5cf6' },
  ];

  const getBranchProgress = (xp: number) => {
    if (xp >= 5000) return 5;
    if (xp >= 2000) return 4;
    if (xp >= 1000) return 3;
    if (xp >= 500) return 2;
    if (xp >= 200) return 1;
    return 0;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="w-full min-h-screen flex flex-col">
      <div
        className="flex-1 flex flex-col mx-auto px-6 py-10"
        style={{ maxWidth: 'var(--content-max-width)', width: '100%' }}
      >
      
        {/* Left Column (Primary, 70%) - Large Hero Skill Tree */}
        <div className="space-y-6">
          
          <header className="mb-6 border-b border-[var(--border-color)] pb-6">
            <h1 className="text-4xl font-black tracking-tight mb-2">Rewards</h1>
            <p className="text-[var(--text-secondary)] text-sm">Your personal growth visualized.</p>
          </header>

          <motion.div variants={itemVariants} initial="hidden" animate="show" className="card p-6 min-h-[500px] flex flex-col items-center justify-center">
            <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase mb-6 self-start">Skill Tree</h3>
            <div className="flex-1 relative flex items-center justify-center w-full">
              {/* SVG Skill Tree */}
              <svg viewBox="-50 -50 500 500" className="w-full max-w-[420px] h-auto overflow-visible">
                <defs>
                  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>

                {/* Central Node */}
                <circle cx="200" cy="200" r="16" fill="var(--bg-card)" stroke="white" strokeWidth="4" filter="url(#glow)" />
                <circle cx="200" cy="200" r="6" fill="var(--accent-purple)" />

                {/* Branches */}
                {categories.map((cat, i) => {
                  const angle = (i * 60 - 90) * (Math.PI / 180);
                  const nodes = getBranchProgress(profile.categoryXP[cat.key as keyof typeof profile.categoryXP] || 0);
                  const MAX_NODES = 5;
                  const distStep = 30;

                  const lines = [];
                  const circles = [];

                  for (let j = 1; j <= MAX_NODES; j++) {
                    const dist = 30 + j * distStep;
                    const prevDist = 30 + (j - 1) * distStep;
                    
                    const x = 200 + Math.cos(angle) * dist;
                    const y = 200 + Math.sin(angle) * dist;
                    const prevX = 200 + Math.cos(angle) * prevDist;
                    const prevY = 200 + Math.sin(angle) * prevDist;

                    const isUnlocked = j <= nodes;

                    // Line from prev to current
                    lines.push(
                      <line 
                        key={`line-${cat.key}-${j}`}
                        x1={prevX} y1={prevY} x2={x} y2={y}
                        stroke={isUnlocked ? cat.color : "var(--border-color)"}
                        strokeWidth={isUnlocked ? "3" : "2"}
                        opacity={isUnlocked ? 1 : 0.3}
                      />
                    );

                    // Node circle
                    circles.push(
                      <circle
                        key={`node-${cat.key}-${j}`}
                        cx={x} cy={y} r={isUnlocked ? 6 : 4}
                        fill={isUnlocked ? cat.color : "var(--bg-primary)"}
                        stroke={isUnlocked ? "transparent" : "var(--border-color)"}
                        strokeWidth="2"
                        filter={isUnlocked ? "url(#glow)" : ""}
                      />
                    );
                  }

                  return (
                    <g key={cat.key}>
                      {lines}
                      {circles}
                      {/* Category Label at the end */}
                      <text
                        x={200 + Math.cos(angle) * 195}
                        y={200 + Math.sin(angle) * 195}
                        fill="var(--text-secondary)"
                        fontSize="10"
                        fontWeight="bold"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {cat.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </motion.div>
          
        </div>

        {/* Right Column (Secondary, 30%) - Stacked progress cards */}
        <div className="space-y-6 lg:mt-[78px]">
          
          {/* Level / Rank Display Card */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card p-6 relative overflow-hidden flex flex-col gap-6">
            <div className="flex items-center gap-6 z-10">
              <div className="relative shrink-0">
                <div className="w-16 h-16 rounded-full border-2 border-[var(--border-color)] flex items-center justify-center bg-[var(--bg-card)] shadow-glow-purple">
                  <div className="text-center">
                    <span className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Lv</span>
                    <span className="text-xl font-black text-white">{profile.level}</span>
                  </div>
                </div>
              </div>
              <div className="flex-1">
                <h2 
                  className="text-lg font-black uppercase tracking-tight"
                  style={{ color: RANK_COLORS[profile.rank], textShadow: `0 0 20px ${RANK_COLORS[profile.rank]}30` }}
                >
                  {profile.rank}
                </h2>
                <p className="text-[10px] text-[var(--text-muted)] font-semibold mt-0.5 uppercase tracking-wider">
                  Journey to Next Rank
                </p>
              </div>
            </div>
            <div className="z-10">
              <div className="mb-2 flex justify-between text-xs font-bold">
                <span className="text-white">{progress.current.toLocaleString()} XP</span>
                <span className="text-[var(--text-muted)]">{progress.needed.toLocaleString()} XP</span>
              </div>
              <div className="h-2 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress.percentage}%` }}
                  transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
                  className="h-full bg-[var(--gradient-purple)]" 
                />
              </div>
            </div>
          </motion.div>

          {/* XP Breakdown Card */}
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="card p-6 space-y-4">
            <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase mb-2">XP Breakdown</h3>
            <div className="space-y-4">
              {categories.map((cat) => {
                const xp = profile.categoryXP[cat.key as keyof typeof profile.categoryXP] || 0;
                const nodes = getBranchProgress(xp);
                return (
                  <div key={cat.key} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${cat.color}15`, color: cat.color }}>
                      <cat.icon size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-white truncate">{cat.label}</span>
                        <span className="text-[10px] font-bold text-[var(--text-muted)]">{xp.toLocaleString()} XP</span>
                      </div>
                      <div className="flex gap-0.5">
                        {[1,2,3,4,5].map(n => (
                          <div 
                            key={n} 
                            className="h-1 flex-1 rounded-sm transition-colors"
                            style={{ backgroundColor: n <= nodes ? cat.color : 'var(--bg-elevated)' }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Rank Journey Card */}
          <motion.div variants={itemVariants} initial="hidden" animate="show" className="card p-6">
            <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase mb-4">Rank Journey</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none snap-x">
              {RANKS.map((rank, i) => {
                const isPast = i < currentRankIndex;
                const isCurrent = i === currentRankIndex;
                const isFuture = i > currentRankIndex;
                return (
                  <div 
                    key={rank}
                    className={cn(
                      "shrink-0 w-24 p-3 rounded-xl border flex flex-col items-center justify-center text-center snap-center transition-all",
                      isCurrent ? "bg-[var(--bg-elevated)] border-[var(--accent-purple)]/50 shadow-glow-purple" :
                      isPast ? "bg-white/5 border-transparent opacity-70" :
                      "bg-transparent border-dashed border-[var(--border-color)] opacity-40"
                    )}
                  >
                    <span className="text-[10px] font-bold block truncate w-full" style={{ color: isFuture ? 'var(--text-muted)' : 'white' }}>
                      {rank}
                    </span>
                    <span className="text-[9px] text-[var(--text-muted)] uppercase tracking-wider mt-0.5">
                      Lv {i * 10 + 1}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>

        </div>
      </div>
    </div>
  );
}

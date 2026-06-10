'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, AreaChart, Area, LineChart, Line, ResponsiveContainer, XAxis, Tooltip, CartesianGrid } from 'recharts';
import { Trophy, Clock, CheckSquare, Flame, Activity } from 'lucide-react';
import { getProfile, getAnalytics, getWeeklyAnalytics, getMonthlyAnalytics, DailyAnalytics, UserProfile } from '@/lib/store';
import { formatHours, cn } from '@/lib/utils';

type TimeRange = 'weekly' | 'monthly' | 'all';

export default function ProgressPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [range, setRange] = useState<TimeRange>('weekly');
  const [data, setData] = useState<DailyAnalytics[]>([]);
  const [allData, setAllData] = useState<DailyAnalytics[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<'momentum' | 'studyHours' | 'tasksCompleted'>('momentum');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setProfile(getProfile());
    setAllData(getAnalytics());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (range === 'weekly') setData(getWeeklyAnalytics());
    else if (range === 'monthly') setData(getMonthlyAnalytics());
    else setData(allData);
  }, [range, allData]);

  if (!mounted || !profile) return null;

  const chartData = data.map(d => ({
    ...d,
    displayDate: new Date(d.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })
  }));

  // Heatmap generation
  const weeks = 7;
  const days = 7;
  const heatmapData = Array(weeks * days).fill(null).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (weeks * days - 1 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayData = allData.find(a => a.date === dateStr);
    return {
      date: dateStr,
      score: dayData?.momentumScore || 0,
      tasks: dayData?.tasksCompleted || 0
    };
  });

  const getHeatmapColor = (score: number) => {
    if (score === 0) return 'bg-[var(--bg-elevated)]';
    if (score < 30) return 'bg-[var(--accent-purple)]/20';
    if (score < 60) return 'bg-[var(--accent-purple)]/40';
    if (score < 80) return 'bg-[var(--accent-purple)]/70';
    return 'bg-[var(--accent-purple)]';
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
      
        <div className="space-y-6">
          
          <header className="mb-6 flex justify-between items-center border-b border-[var(--border-color)] pb-6">
            <div>
              <h1 className="text-4xl font-black tracking-tight mb-2">Progress</h1>
              <p className="text-[var(--text-secondary)] text-sm">Analytics and consistency tracking.</p>
            </div>
            
            <div className="tab-group flex-shrink-0">
              {(['weekly', 'monthly', 'all'] as TimeRange[]).map(tab => (
                <button
                  key={tab}
                  onClick={() => setRange(tab)}
                  className={cn("tab capitalize py-1.5 px-4 text-xs font-bold", range === tab && "tab-active")}
                >
                  {tab}
                </button>
              ))}
            </div>
          </header>

          {/* Main Progress Graph */}
          <div className="card h-[450px] flex flex-col justify-between">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase">
                {selectedMetric === 'momentum' ? 'Momentum Score' : selectedMetric === 'studyHours' ? 'Study Hours' : 'Tasks Completed'}
              </h3>
              
              <div className="tab-group">
                {(['momentum', 'studyHours', 'tasksCompleted'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => setSelectedMetric(m)}
                    className={cn("tab py-1.5 px-3 text-xs font-bold", selectedMetric === m ? "tab-active" : "")}
                  >
                    {m === 'momentum' ? 'Momentum' : m === 'studyHours' ? 'Study Hours' : 'Tasks'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 w-full h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                {selectedMetric === 'momentum' && (
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="displayDate" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(19, 19, 24, 0.9)', borderColor: 'rgba(255, 255, 255, 0.08)', borderRadius: '16px', backdropFilter: 'blur(8px)' }}
                      itemStyle={{ color: 'var(--accent-purple-light)', fontWeight: 'bold' }}
                      labelStyle={{ color: 'var(--text-muted)', fontWeight: 'bold' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="momentumScore" 
                      stroke="var(--accent-purple)" 
                      strokeWidth={3}
                      dot={{ fill: 'var(--bg-card)', stroke: 'var(--accent-purple)', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, fill: 'var(--accent-purple-light)' }}
                    />
                  </LineChart>
                )}
                {selectedMetric === 'studyHours' && (
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorStudyHours" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-blue)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--accent-blue)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="displayDate" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(19, 19, 24, 0.9)', borderColor: 'rgba(255, 255, 255, 0.08)', borderRadius: '16px', backdropFilter: 'blur(8px)' }}
                      itemStyle={{ color: 'var(--accent-blue-light)', fontWeight: 'bold' }}
                      labelStyle={{ color: 'var(--text-muted)', fontWeight: 'bold' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="studyHours" 
                      stroke="var(--accent-blue)" 
                      strokeWidth={3}
                      fill="url(#colorStudyHours)" 
                    />
                  </AreaChart>
                )}
                {selectedMetric === 'tasksCompleted' && (
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="displayDate" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip 
                      cursor={{ fill: 'rgba(255, 255, 255, 0.02)' }}
                      contentStyle={{ backgroundColor: 'rgba(19, 19, 24, 0.9)', borderColor: 'rgba(255, 255, 255, 0.08)', borderRadius: '16px', backdropFilter: 'blur(8px)' }}
                    />
                    <Bar 
                      dataKey="tasksCompleted" 
                      fill="var(--accent-purple)" 
                      radius={[4, 4, 0, 0]} 
                      maxBarSize={40}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Right Column (Secondary, 30%) - Analytics Grid */}
        <div className="space-y-6">
          
          {/* Key Metrics Stats Grid */}
          <div className="card p-6 space-y-4">
            <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase mb-2">Metrics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold block">Total XP</span>
                <span className="text-lg font-black text-white">{profile.xp.toLocaleString()}</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold block">Study Time</span>
                <span className="text-lg font-black text-white">{formatHours(profile.totalStudyHours)}</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold block">Tasks Done</span>
                <span className="text-lg font-black text-white">{profile.totalTasksCompleted}</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold block">Max Streak</span>
                <span className="text-lg font-black text-white">{profile.longestStreak} Days</span>
              </div>
            </div>
          </div>

          {/* Consistency Heatmap */}
          <div className="card p-6">
            <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase mb-6 flex items-center gap-2">
              <Flame size={16} /> Consistency
            </h3>
            <div className="overflow-x-auto pb-2">
              <div className="flex gap-1.5 min-w-max">
                {Array.from({ length: weeks }).map((_, wIndex) => (
                  <div key={wIndex} className="flex flex-col gap-1.5">
                    {Array.from({ length: days }).map((_, dIndex) => {
                      const dayData = heatmapData[wIndex * days + dIndex];
                      return (
                        <div
                          key={dIndex}
                          title={`${dayData.date}: Score ${dayData.score}, ${dayData.tasks} tasks`}
                          className={cn(
                            "w-3.5 h-3.5 rounded-sm transition-colors hover:ring-2 hover:ring-white",
                            getHeatmapColor(dayData.score)
                          )}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5 mt-4 text-[10px] text-[var(--text-muted)] justify-end font-bold select-none">
              <span>Less</span>
              <div className="w-2.5 h-2.5 rounded-sm bg-[var(--bg-elevated)]" />
              <div className="w-2.5 h-2.5 rounded-sm bg-[var(--accent-purple)]/20" />
              <div className="w-2.5 h-2.5 rounded-sm bg-[var(--accent-purple)]/40" />
              <div className="w-2.5 h-2.5 rounded-sm bg-[var(--accent-purple)]/70" />
              <div className="w-2.5 h-2.5 rounded-sm bg-[var(--accent-purple)]" />
              <span>More</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

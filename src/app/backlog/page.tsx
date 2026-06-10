'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from 'recharts';
import { Plus, Trash2, Brain, Check, TrendingDown, Layers } from 'lucide-react';
import { getBacklog, addBacklogItem, updateBacklogItem, deleteBacklogItem, getBacklogStats, getAnalytics, BacklogItem, DailyAnalytics } from '@/lib/store';
import { generateRecoveryPlan } from '@/lib/ai';
import { cn } from '@/lib/utils';

export default function BacklogPage() {
  const [items, setItems] = useState<BacklogItem[]>([]);
  const [stats, setStats] = useState(getBacklogStats());
  const [analytics, setAnalytics] = useState<DailyAnalytics[]>([]);
  const [recoveryPlan, setRecoveryPlan] = useState('Loading recovery plan...');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Form State
  const [form, setForm] = useState({
    chapter: '',
    subject: '',
    pendingLectures: 0,
    pendingDPP: 0,
    pendingRevision: 0,
    pendingQuestions: 0,
  });

  const loadData = () => {
    setItems(getBacklog());
    setStats(getBacklogStats());
    setAnalytics(getAnalytics().slice(-14)); // last 14 days
  };

  useEffect(() => {
    loadData();
    generateRecoveryPlan().then(setRecoveryPlan).catch(console.error);
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const handleIncrement = (id: string, field: 'completedLectures' | 'completedDPP' | 'completedRevision' | 'completedQuestions', max: number) => {
    const item = items.find(i => i.id === id);
    if (!item || item[field] >= max) return;
    updateBacklogItem(id, { [field]: item[field] + 1 });
    loadData();
  };

  const handleDelete = (id: string) => {
    deleteBacklogItem(id);
    loadData();
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.chapter.trim()) return;
    addBacklogItem(form);
    setIsFormOpen(false);
    setForm({ chapter: '', subject: '', pendingLectures: 0, pendingDPP: 0, pendingRevision: 0, pendingQuestions: 0 });
    loadData();
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'excellent': return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'good': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'warning': return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
      case 'critical': return 'text-red-400 bg-red-400/10 border-red-400/20';
      default: return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 50) return 'text-amber-500';
    return 'text-red-500';
  };

  // Generate burn-down data
  let burndownData = analytics.map(a => ({
    date: new Date(a.date).toLocaleDateString(undefined, {month:'short', day:'numeric'}),
    pending: Math.max(0, stats.totalPending + a.backlogReduction * 5) // Mock historical pending
  })).reverse();
  
  if (burndownData.length < 2) {
    burndownData = [
      { date: 'Start', pending: stats.totalPending + 10 },
      { date: 'Today', pending: stats.totalPending }
    ];
  }

  return (
    <div className="w-full min-h-screen flex flex-col">
      <div
        className="flex-1 flex flex-col mx-auto px-6 py-10"
        style={{ maxWidth: 'var(--content-max-width)', width: '100%' }}
      >
      
        <div className="space-y-6">
          
          <header className="mb-6 flex justify-between items-center border-b border-[var(--border-color)] pb-6">
            <div>
              <h1 className="text-4xl font-black tracking-tight mb-2">Backlog</h1>
              <p className="text-[var(--text-secondary)] text-sm">Turn overwhelm into execution.</p>
            </div>
            <button 
              onClick={() => setIsFormOpen(true)} 
              className="btn-primary flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-full"
            >
              <Plus size={18} /> Add Chapter
            </button>
          </header>

          <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
            <Layers className="text-[var(--accent-purple)]" size={20} />
            Pending Chapters ({items.length})
          </h2>

          <AnimatePresence>
            {items.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card p-10 text-center">
                <Check size={48} className="mx-auto text-green-500 mb-4 opacity-50" />
                <h3 className="text-xl font-bold text-white mb-2">Backlog Clear!</h3>
                <p className="text-[var(--text-secondary)] text-sm">You have no pending chapters. Great job.</p>
              </motion.div>
            ) : (
              items.map(item => {
                const perc = item.pendingLectures + item.pendingDPP + item.pendingRevision + item.pendingQuestions > 0 
                  ? Math.round(((item.completedLectures + item.completedDPP + item.completedRevision + item.completedQuestions) / 
                    (item.pendingLectures + item.pendingDPP + item.pendingRevision + item.pendingQuestions)) * 100) 
                  : 100;

                return (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    key={item.id}
                    className="card p-6 relative group overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-full h-1 bg-[var(--bg-elevated)]">
                      <div className="h-full bg-[var(--accent-purple)] transition-all duration-1000" style={{ width: `${perc}%` }} />
                    </div>

                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <span className="badge badge-purple mb-2">{item.subject}</span>
                        <h3 className="text-2xl font-bold text-white">{item.chapter}</h3>
                      </div>
                      <button 
                        onClick={() => handleDelete(item.id)}
                        className="p-2 text-[var(--text-muted)] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                      {/* Lectures */}
                      {item.pendingLectures > 0 && (
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-[var(--text-secondary)]">Lectures</span>
                              <span className="font-medium text-white">{item.completedLectures} / {item.pendingLectures}</span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                              <div className="h-full bg-blue-500" style={{ width: `${(item.completedLectures / item.pendingLectures) * 100}%` }} />
                            </div>
                          </div>
                          <button 
                            onClick={() => handleIncrement(item.id, 'completedLectures', item.pendingLectures)}
                            disabled={item.completedLectures >= item.pendingLectures}
                            className="ml-4 w-8 h-8 rounded bg-[var(--bg-elevated)] hover:bg-[var(--accent-blue)]/20 text-white disabled:opacity-30 flex items-center justify-center font-bold"
                          >
                            +1
                          </button>
                        </div>
                      )}

                      {/* DPP */}
                      {item.pendingDPP > 0 && (
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-[var(--text-secondary)]">DPP</span>
                              <span className="font-medium text-white">{item.completedDPP} / {item.pendingDPP}</span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                              <div className="h-full bg-purple-500" style={{ width: `${(item.completedDPP / item.pendingDPP) * 100}%` }} />
                            </div>
                          </div>
                          <button 
                            onClick={() => handleIncrement(item.id, 'completedDPP', item.pendingDPP)}
                            disabled={item.completedDPP >= item.pendingDPP}
                            className="ml-4 w-8 h-8 rounded bg-[var(--bg-elevated)] hover:bg-[var(--accent-purple)]/20 text-white disabled:opacity-30 flex items-center justify-center font-bold"
                          >
                            +1
                          </button>
                        </div>
                      )}

                      {/* Revision */}
                      {item.pendingRevision > 0 && (
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-[var(--text-secondary)]">Revision</span>
                              <span className="font-medium text-white">{item.completedRevision} / {item.pendingRevision}</span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                              <div className="h-full bg-amber-500" style={{ width: `${(item.completedRevision / item.pendingRevision) * 100}%` }} />
                            </div>
                          </div>
                          <button 
                            onClick={() => handleIncrement(item.id, 'completedRevision', item.pendingRevision)}
                            disabled={item.completedRevision >= item.pendingRevision}
                            className="ml-4 w-8 h-8 rounded bg-[var(--bg-elevated)] hover:bg-amber-500/20 text-white disabled:opacity-30 flex items-center justify-center font-bold"
                          >
                            +1
                          </button>
                        </div>
                      )}

                      {/* Questions */}
                      {item.pendingQuestions > 0 && (
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-[var(--text-secondary)]">Questions</span>
                              <span className="font-medium text-white">{item.completedQuestions} / {item.pendingQuestions}</span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                              <div className="h-full bg-green-500" style={{ width: `${(item.completedQuestions / item.pendingQuestions) * 100}%` }} />
                            </div>
                          </div>
                          <button 
                            onClick={() => handleIncrement(item.id, 'completedQuestions', item.pendingQuestions)}
                            disabled={item.completedQuestions >= item.pendingQuestions}
                            className="ml-4 w-8 h-8 rounded bg-[var(--bg-elevated)] hover:bg-green-500/20 text-white disabled:opacity-30 flex items-center justify-center text-sm font-bold"
                          >
                            +10
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>

        {/* Right Column (Secondary, 30%) - Stacked cards */}
        <div className="space-y-6">
          
          {/* Backlog Health Card */}
          <div className="card space-y-4">
            <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase mb-2">Backlog Health</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold block">Score</span>
                <span className={cn("text-lg font-black", getScoreColor(stats.score))}>{stats.score}/100</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold block">Workload</span>
                <span className="text-lg font-black text-white">~{stats.totalHours}h</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold block">Est. Finish</span>
                <span className="text-lg font-black text-[var(--accent-blue-light)]">
                  {new Date(stats.completionDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold block">Status</span>
                <div className={cn("px-2 py-0.5 rounded-md border text-[10px] inline-flex items-center justify-center font-bold uppercase tracking-wider select-none", getHealthColor(stats.health))}>
                  {stats.health}
                </div>
              </div>
            </div>
          </div>

          {/* Backlog Burn Chart */}
          <div className="card p-5">
            <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase mb-4 flex items-center gap-2">
              <TrendingDown size={16} /> Burn-down
            </h3>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={burndownData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorBurn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent-purple)" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="var(--accent-purple)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="var(--border-color)" tick={{fill: 'var(--text-muted)', fontSize: 10}} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(19, 19, 24, 0.9)', borderColor: 'rgba(255, 255, 255, 0.08)', borderRadius: '16px', backdropFilter: 'blur(8px)' }}
                    itemStyle={{ color: 'var(--accent-purple-light)' }}
                  />
                  <Area type="monotone" dataKey="pending" stroke="var(--accent-purple)" strokeWidth={3} fill="url(#colorBurn)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Recovery Plan */}
          <div className="card-glass p-6">
            <h3 className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase mb-4 flex items-center gap-2">
              <Brain size={16} className="text-[var(--accent-blue-light)]" /> AI Recovery Plan
            </h3>
            <div className="text-[var(--text-primary)] text-sm leading-relaxed whitespace-pre-wrap font-semibold">
              {recoveryPlan}
            </div>
            <div className="mt-6 pt-4 border-t border-[var(--border-color)]">
              <p className="text-xs text-[var(--text-secondary)]">
                Daily target: <strong className="text-white">{stats.dailyTarget} hours</strong> required to stay on track.
              </p>
            </div>
          </div>
        </div>

      {/* Add Chapter Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="modal-content relative"
            >
              <h2 className="text-2xl font-bold mb-6 text-white">Add Backlog Chapter</h2>
              <form onSubmit={handleSaveForm} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Chapter Name</label>
                    <input required type="text" value={form.chapter} onChange={e => setForm({...form, chapter: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Subject</label>
                    <input required type="text" value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Pending Lectures</label>
                    <input type="number" min="0" value={form.pendingLectures} onChange={e => setForm({...form, pendingLectures: parseInt(e.target.value)||0})} />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Pending DPP</label>
                    <input type="number" min="0" value={form.pendingDPP} onChange={e => setForm({...form, pendingDPP: parseInt(e.target.value)||0})} />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Pending Revision (times)</label>
                    <input type="number" min="0" value={form.pendingRevision} onChange={e => setForm({...form, pendingRevision: parseInt(e.target.value)||0})} />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">Pending Questions</label>
                    <input type="number" min="0" step="10" value={form.pendingQuestions} onChange={e => setForm({...form, pendingQuestions: parseInt(e.target.value)||0})} />
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6 pt-4">
                  <button type="button" onClick={() => setIsFormOpen(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" className="btn-primary">Add Chapter</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}

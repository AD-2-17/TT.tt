'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Wand2, Loader2 } from 'lucide-react';
import { Task, TaskType, Priority, EnergyLevel, Recurring } from '@/lib/store';
import { parseNaturalLanguageTask } from '@/lib/ai';

interface TaskFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskData: Partial<Task>) => void;
  initialData?: Task;
}

export default function TaskForm({ isOpen, onClose, onSave, initialData }: TaskFormProps) {
  const [nlInput, setNlInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [formData, setFormData] = useState<Partial<Task>>({
    title: '',
    type: 'custom',
    priority: 'medium',
    duration: 60,
    category: 'General',
    deadline: new Date().toISOString().split('T')[0],
    scheduledDate: new Date().toISOString().split('T')[0],
    scheduledTime: '',
    energyLevel: 'medium',
    recurring: 'none'
  });

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    }
  }, [initialData]);

  const handleParse = async () => {
    if (!nlInput.trim()) return;
    setIsParsing(true);
    try {
      const parsed = await parseNaturalLanguageTask(nlInput);
      if (parsed) {
        setFormData(prev => ({ ...prev, ...parsed }));
      }
    } catch (e) {
      console.error(e);
    }
    setIsParsing(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim()) return;
    onSave(formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="modal-content relative max-w-2xl w-full"
      >
        <button onClick={onClose} className="absolute top-6 right-6 text-[var(--text-muted)] hover:text-white">
          <X size={24} />
        </button>

        <h2 className="text-2xl font-bold mb-6 text-white">{initialData ? 'Edit Task' : 'New Task'}</h2>

        {!initialData && (
          <div className="mb-6 p-4 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
            <label className="block text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
              Natural Language Entry
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Tomorrow 9am complete Electrostatics Lecture 23"
                value={nlInput}
                onChange={e => setNlInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleParse())}
                className="flex-1 bg-transparent border-none p-2 text-white placeholder:text-[var(--text-muted)] focus:ring-0 shadow-none"
              />
              <button
                type="button"
                onClick={handleParse}
                disabled={isParsing || !nlInput.trim()}
                className="shrink-0 p-2 rounded-lg bg-[var(--accent-purple)]/20 text-[var(--accent-purple-light)] hover:bg-[var(--accent-purple)]/30 disabled:opacity-50 transition-colors"
              >
                {isParsing ? <Loader2 size={20} className="animate-spin" /> : <Wand2 size={20} />}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Title *</label>
            <input
              required
              type="text"
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Type</label>
              <select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value as TaskType })}>
                <option value="lecture">Lecture</option>
                <option value="dpp">DPP</option>
                <option value="revision">Revision</option>
                <option value="workout">Workout</option>
                <option value="basketball">Basketball</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Category</label>
              <input
                type="text"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Date</label>
              <input
                type="date"
                value={formData.scheduledDate}
                onChange={e => setFormData({ ...formData, scheduledDate: e.target.value, deadline: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Time (Optional)</label>
              <input
                type="time"
                value={formData.scheduledTime || ''}
                onChange={e => setFormData({ ...formData, scheduledTime: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Duration (min)</label>
              <input
                type="number"
                min="5"
                value={formData.duration}
                onChange={e => setFormData({ ...formData, duration: parseInt(e.target.value) || 60 })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Priority</label>
              <select value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value as Priority })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Energy Required</label>
              <select value={formData.energyLevel} onChange={e => setFormData({ ...formData, energyLevel: e.target.value as EnergyLevel })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Recurring</label>
            <select value={formData.recurring} onChange={e => setFormData({ ...formData, recurring: e.target.value as Recurring })}>
              <option value="none">None</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-[var(--border-color)]">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Task</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

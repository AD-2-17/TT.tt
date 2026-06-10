'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Trash2, Edit2, Inbox } from 'lucide-react';
import { getTasks, addTask, updateTask, deleteTask, completeTask, Task } from '@/lib/store';
import { getTypeIcon, getPriorityColor, cn, isOverdue } from '@/lib/utils';
import TaskForm from '@/components/tasks/TaskForm';

type FilterTab = 'all' | 'today' | 'upcoming' | 'completed';

interface XpPopup {
  id: string;
  xp: number;
  x: number;
  y: number;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<FilterTab>('today');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>(undefined);
  const [xpPopups, setXpPopups] = useState<XpPopup[]>([]);
  const [mounted, setMounted] = useState(false);

  const loadTasks = () => {
    setTasks(getTasks());
  };

  useEffect(() => {
    loadTasks();
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredTasks = tasks.filter(t => {
    if (filter === 'completed') return t.status === 'completed';
    if (t.status === 'completed') return false; // Other tabs hide completed
    
    if (filter === 'today') return t.scheduledDate === todayStr || isOverdue(t.deadline);
    if (filter === 'upcoming') return t.scheduledDate > todayStr;
    return true; // 'all'
  }).sort((a, b) => {
    if (a.scheduledDate !== b.scheduledDate) return a.scheduledDate.localeCompare(b.scheduledDate);
    if (!a.scheduledTime) return 1;
    if (!b.scheduledTime) return -1;
    return a.scheduledTime.localeCompare(b.scheduledTime);
  });

  const handleSaveTask = (taskData: Partial<Task>) => {
    if (editingTask) {
      updateTask(editingTask.id, taskData);
    } else {
      addTask(taskData as any);
    }
    loadTasks();
  };

  const handleComplete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const result = completeTask(id);
    if (result) {
      const popupId = Math.random().toString();
      setXpPopups(prev => [...prev, { id: popupId, xp: result.xpGained, x: rect.left, y: rect.top }]);
      loadTasks();
      setTimeout(() => {
        setXpPopups(prev => prev.filter(p => p.id !== popupId));
      }, 1500);
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteTask(id);
    loadTasks();
  };

  return (
    <div className="w-full min-h-screen flex flex-col">
      <div
        className="flex-1 flex flex-col mx-auto px-6 py-10 relative"
        style={{ maxWidth: 'var(--content-max-width)', width: '100%' }}
      >
          
          <header className="mb-6 flex justify-between items-center border-b border-[var(--border-color)] pb-6">
            <div>
              <h1 className="text-4xl font-black tracking-tight mb-2">Tasks</h1>
              <p className="text-[var(--text-secondary)] text-sm">Manage your execution queue.</p>
            </div>
            <button 
              onClick={() => { setEditingTask(undefined); setIsFormOpen(true); }} 
              className="btn-primary flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-full"
            >
              <Plus size={18} /> New Task
            </button>
          </header>

          <div className="flex justify-between items-center mb-4">
            <div className="tab-group">
              {(['today', 'upcoming', 'all', 'completed'] as FilterTab[]).map(tab => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={cn("tab capitalize py-1.5 px-4 text-xs font-bold", filter === tab && "tab-active")}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {filteredTasks.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="py-20 flex flex-col items-center justify-center text-center card-glass"
                >
                  <div className="w-16 h-16 rounded-2xl bg-[var(--bg-elevated)] flex items-center justify-center mb-4">
                    <Inbox size={32} className="text-[var(--text-muted)]" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">No tasks found</h3>
                  <p className="text-[var(--text-secondary)] text-sm">
                    {filter === 'completed' ? "You haven't completed any tasks yet." : "Your execution queue is empty."}
                  </p>
                </motion.div>
              ) : (
                filteredTasks.map(task => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    whileHover={{ scale: 1.01 }}
                    key={task.id}
                    onClick={() => { setEditingTask(task); setIsFormOpen(true); }}
                    className={cn(
                      "card p-4 flex items-center gap-4 cursor-pointer group",
                      task.status === 'completed' ? "opacity-60 bg-[var(--bg-primary)] border-transparent" : "hover:border-[var(--accent-purple)]/50"
                    )}
                  >
                    <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center text-xl shrink-0">
                      {getTypeIcon(task.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="badge badge-purple">{task.category}</span>
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: getPriorityColor(task.priority) }} title={`Priority: ${task.priority}`} />
                        {task.status !== 'completed' && isOverdue(task.deadline) && (
                          <span className="badge badge-red">Overdue</span>
                        )}
                      </div>
                      <h3 className={cn("text-lg font-bold truncate transition-colors", task.status === 'completed' ? "line-through text-[var(--text-muted)]" : "text-white")}>
                        {task.title}
                      </h3>
                      <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)] mt-1">
                        <span>{task.duration} min</span>
                        {task.scheduledTime && <span>• {task.scheduledTime}</span>}
                        {task.scheduledDate !== todayStr && <span>• {new Date(task.scheduledDate).toLocaleDateString(undefined, {month:'short', day:'numeric'})}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity md:opacity-100">
                      {task.status !== 'completed' && (
                        <button
                          onClick={(e) => handleComplete(e, task.id)}
                          className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--accent-green)]/20 hover:text-green-500 flex items-center justify-center transition-colors text-[var(--text-muted)] border border-[var(--border-color)] hover:border-green-500/30"
                          title="Complete Task"
                        >
                          <Check size={20} />
                        </button>
                      )}
                      <button
                        onClick={(e) => handleDelete(e, task.id)}
                        className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] hover:bg-red-500/20 hover:text-red-500 flex items-center justify-center transition-colors text-[var(--text-muted)] border border-[var(--border-color)] hover:border-red-500/30"
                        title="Delete Task"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

        <TaskForm
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          initialData={editingTask}
          onSave={handleSaveTask}
        />

        {/* XP Popups */}
        {xpPopups.map(popup => (
          <motion.div
            key={popup.id}
            initial={{ opacity: 0, y: 0, scale: 0.5 }}
            animate={{ opacity: 1, y: -50, scale: 1.2 }}
            exit={{ opacity: 0 }}
            className="fixed z-50 font-black text-2xl text-[var(--accent-purple-light)] drop-shadow-lg pointer-events-none"
            style={{ left: popup.x - 20, top: popup.y - 20 }}
          >
            +{popup.xp} XP
          </motion.div>
        ))}
      </div>
    </div>
  );
}

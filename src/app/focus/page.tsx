'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pause, Play, Check } from 'lucide-react';
import { getTaskById, startFocusSession, completeFocusSession, completeTask, getProfile, Task, UserProfile } from '@/lib/store';
import { getTypeIcon } from '@/lib/utils';
import Confetti from 'react-dom-confetti';

const STATUS_MESSAGES = [
  { p: 0, text: 'Just started. Lock in.' },
  { p: 25, text: 'Building momentum...' },
  { p: 50, text: 'Over halfway. Push through.' },
  { p: 75, text: 'Almost there. Finish strong.' },
  { p: 100, text: 'Complete. You did it.' },
];

const getStatusMessage = (perc: number) => {
  if (perc >= 100) return STATUS_MESSAGES[4].text;
  if (perc >= 75) return STATUS_MESSAGES[3].text;
  if (perc >= 50) return STATUS_MESSAGES[2].text;
  if (perc >= 25) return STATUS_MESSAGES[1].text;
  return STATUS_MESSAGES[0].text;
};

function FocusContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const taskId = searchParams.get('taskId');

  const [task, setTask] = useState<Task | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  
  const [timeLeft, setTimeLeft] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [xpGained, setXpGained] = useState(0);
  
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!taskId) {
      router.push('/');
      return;
    }

    const t = getTaskById(taskId);
    if (!t) {
      router.push('/');
      return;
    }

    setTask(t);
    setTimeLeft(t.duration * 60);
    
    // Start session
    const session = startFocusSession(t.id, t.title, t.duration);
    setSessionId(session.id);
    
    setProfile(getProfile());
    setMounted(true);
  }, [taskId, router]);

  useEffect(() => {
    if (!mounted || isPaused || isCompleted || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [mounted, isPaused, isCompleted, timeLeft]);

  if (!mounted || !task) return null;

  const totalSeconds = task.duration * 60;
  const progressPerc = totalSeconds > 0 ? ((totalSeconds - timeLeft) / totalSeconds) * 100 : 0;
  
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const timeDisplay = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const handleComplete = () => {
    setIsCompleted(true);
    if (sessionId) completeFocusSession(sessionId);
    const result = completeTask(task.id);
    if (result) {
      setXpGained(result.xpGained);
    }
    setProfile(getProfile()); // Refresh profile to get new rank if leveled up

    // Redirect after celebration
    setTimeout(() => {
      router.push('/');
    }, 4000);
  };

  const handleExit = () => {
    if (confirm('Exit focus mode? Session progress will be lost.')) {
      router.push('/');
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center relative overflow-hidden text-white font-sans selection:bg-[var(--accent-purple)]/30 w-full">
      
      {/* Background Orb */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[var(--accent-purple)]/10 rounded-full blur-[100px] -z-10 animate-pulse-glow" />

      {/* Exit Button */}
      {!isCompleted && (
        <button 
          onClick={handleExit}
          className="absolute top-8 left-8 p-3 rounded-full bg-white/5 hover:bg-white/10 text-[var(--text-muted)] hover:text-white transition-colors"
        >
          <X size={24} />
        </button>
      )}

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {!isCompleted ? (
          <motion.div 
            key="focus"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 1.05 }}
            className="flex flex-col items-center w-full max-w-xl px-6"
          >
            {/* Task Info */}
            <div className="text-center mb-16">
              <span className="badge badge-purple mb-4 text-sm px-4 py-1.5">{task.category}</span>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 flex items-center justify-center gap-3">
                <span className="text-[var(--accent-purple)]">{getTypeIcon(task.type)}</span>
                {task.title}
              </h1>
              <p className="text-[var(--text-secondary)] text-lg uppercase tracking-widest font-semibold">
                {getStatusMessage(progressPerc)}
              </p>
            </div>

            {/* Timer Circle */}
            <div className="relative w-72 h-72 md:w-80 md:h-80 mb-16">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="50%" cy="50%" r="48%"
                  stroke="currentColor" strokeWidth="4" fill="none"
                  className="text-white/5"
                />
                <circle
                  cx="50%" cy="50%" r="48%"
                  stroke="var(--accent-purple)" strokeWidth="8" fill="none"
                  strokeDasharray="301.59%" /* 2 * PI * 48 */
                  strokeDashoffset={`${301.59 * (timeLeft / totalSeconds)}%`}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-linear shadow-glow-purple"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-7xl font-black tracking-tighter" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {timeDisplay}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-6">
              <button 
                onClick={() => setIsPaused(!isPaused)}
                className="w-16 h-16 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors border border-white/10"
              >
                {isPaused ? <Play size={24} fill="currentColor" /> : <Pause size={24} fill="currentColor" />}
              </button>
              
              <button 
                onClick={handleComplete}
                className="btn-primary py-4 px-10 text-lg rounded-full flex items-center gap-2 shadow-glow-purple group hover:scale-105"
              >
                <Check size={24} className="group-hover:scale-110 transition-transform" />
                COMPLETE
              </button>
            </div>

            {/* Linear Progress */}
            <div className="w-full max-w-sm mt-16">
              <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] transition-all duration-1000"
                  style={{ width: `${progressPerc}%` }}
                />
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="celebration"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center text-center z-10"
          >
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Confetti active={isCompleted} config={{ spread: 360, elementCount: 200, colors: ['#8b5cf6', '#3b82f6', '#ffffff'] }} />
            </div>

            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5, type: 'spring' }}
              className="w-24 h-24 rounded-full bg-[var(--accent-purple)] flex items-center justify-center mb-8 shadow-glow-purple"
            >
              <Check size={48} className="text-white" strokeWidth={3} />
            </motion.div>

            <motion.h2 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 1, type: 'spring', bounce: 0.6 }}
              className="text-6xl md:text-8xl font-black mb-4 text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400"
            >
              +{xpGained} XP
            </motion.h2>

            <motion.p 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 2 }}
              className="text-2xl font-bold text-[var(--accent-purple-light)]"
            >
              Level {profile?.level} • {profile?.rank}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FocusPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black flex items-center justify-center text-white">Loading...</div>}>
      <FocusContent />
    </Suspense>
  );
}

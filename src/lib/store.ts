import { v4 as uuidv4 } from 'uuid';

// ─── Types ───────────────────────────────────────────────────────

export type TaskType = 'lecture' | 'dpp' | 'revision' | 'workout' | 'basketball' | 'custom';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'skipped';
export type EnergyLevel = 'low' | 'medium' | 'high';
export type Recurring = 'daily' | 'weekly' | 'none';

export interface Task {
  id: string;
  title: string;
  type: TaskType;
  priority: Priority;
  duration: number;
  category: string;
  deadline: string;
  status: TaskStatus;
  energyLevel: EnergyLevel;
  scheduledDate: string;
  scheduledTime?: string;
  recurring: Recurring;
  xpValue: number;
  createdAt: string;
  completedAt?: string;
}

export interface BacklogItem {
  id: string;
  chapter: string;
  subject: string;
  pendingLectures: number;
  completedLectures: number;
  pendingDPP: number;
  completedDPP: number;
  pendingRevision: number;
  completedRevision: number;
  pendingQuestions: number;
  completedQuestions: number;
  createdAt: string;
  targetDate?: string;
}

export interface FocusSession {
  id: string;
  taskId: string;
  taskTitle: string;
  startTime: string;
  endTime?: string;
  duration: number;
  actualDuration?: number;
  completed: boolean;
}

export interface UserProfile {
  xp: number;
  level: number;
  rank: string;
  currentStreak: number;
  longestStreak: number;
  totalTasksCompleted: number;
  totalStudyHours: number;
  totalWorkouts: number;
  joinedAt: string;
  lastActiveDate: string;
  categoryXP: {
    academics: number;
    fitness: number;
    discipline: number;
    consistency: number;
    creation: number;
    knowledge: number;
  };
}

export interface DailyAnalytics {
  date: string;
  tasksCompleted: number;
  tasksTotal: number;
  studyHours: number;
  workoutCompleted: boolean;
  basketballCompleted: boolean;
  xpEarned: number;
  momentumScore: number;
  backlogReduction: number;
}

export interface LockedBlock {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  days: string[];
}

export interface UserSettings {
  geminiApiKey: string;
  openaiApiKey: string;
  lockedBlocks: LockedBlock[];
  dailyStudyTarget: number;
}

// ─── Keys ────────────────────────────────────────────────────────

const KEYS = {
  tasks: 'ascend_tasks',
  backlog: 'ascend_backlog',
  profile: 'ascend_profile',
  analytics: 'ascend_analytics',
  sessions: 'ascend_sessions',
  settings: 'ascend_settings',
} as const;

// ─── Helpers ─────────────────────────────────────────────────────

function get<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function set<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Default Profile ─────────────────────────────────────────────

function defaultProfile(): UserProfile {
  return {
    xp: 0,
    level: 1,
    rank: 'Dormant',
    currentStreak: 0,
    longestStreak: 0,
    totalTasksCompleted: 0,
    totalStudyHours: 0,
    totalWorkouts: 0,
    joinedAt: new Date().toISOString(),
    lastActiveDate: '',
    categoryXP: {
      academics: 0,
      fitness: 0,
      discipline: 0,
      consistency: 0,
      creation: 0,
      knowledge: 0,
    },
  };
}

function defaultSettings(): UserSettings {
  return {
    geminiApiKey: '',
    openaiApiKey: '',
    lockedBlocks: [],
    dailyStudyTarget: 8,
  };
}

// ─── Tasks ───────────────────────────────────────────────────────

export function getTasks(): Task[] {
  return get<Task[]>(KEYS.tasks, []);
}

export function getTasksByDate(date: string): Task[] {
  return getTasks().filter(t => t.scheduledDate === date);
}

export function getTaskById(id: string): Task | undefined {
  return getTasks().find(t => t.id === id);
}

export function addTask(task: Omit<Task, 'id' | 'createdAt' | 'xpValue'>): Task {
  const xpMap: Record<TaskType, number> = {
    lecture: 100,
    dpp: 75,
    revision: 60,
    workout: 50,
    basketball: 40,
    custom: 30,
  };
  const newTask: Task = {
    ...task,
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    xpValue: xpMap[task.type],
  };
  const tasks = getTasks();
  tasks.push(newTask);
  set(KEYS.tasks, tasks);
  return newTask;
}

export function updateTask(id: string, updates: Partial<Task>): Task | null {
  const tasks = getTasks();
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return null;
  tasks[idx] = { ...tasks[idx], ...updates };
  set(KEYS.tasks, tasks);
  return tasks[idx];
}

export function deleteTask(id: string): void {
  const tasks = getTasks().filter(t => t.id !== id);
  set(KEYS.tasks, tasks);
}

export function completeTask(id: string): { task: Task; xpGained: number } | null {
  const task = getTaskById(id);
  if (!task) return null;

  const now = new Date().toISOString();
  updateTask(id, { status: 'completed', completedAt: now });

  const profile = getProfile();
  const xpGained = task.xpValue;
  profile.xp += xpGained;
  profile.totalTasksCompleted += 1;

  if (['lecture', 'dpp', 'revision'].includes(task.type)) {
    profile.totalStudyHours += task.duration / 60;
    profile.categoryXP.academics += xpGained;
    profile.categoryXP.knowledge += Math.floor(xpGained * 0.5);
  } else if (['workout', 'basketball'].includes(task.type)) {
    profile.totalWorkouts += 1;
    profile.categoryXP.fitness += xpGained;
  } else {
    profile.categoryXP.creation += xpGained;
  }

  profile.categoryXP.discipline += Math.floor(xpGained * 0.2);
  profile.categoryXP.consistency += Math.floor(xpGained * 0.1);

  // Update level and rank
  const { level, rank } = calculateLevelAndRank(profile.xp);
  profile.level = level;
  profile.rank = rank;

  // Streak
  const today = new Date().toISOString().split('T')[0];
  if (profile.lastActiveDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (profile.lastActiveDate === yesterday) {
      profile.currentStreak += 1;
    } else if (profile.lastActiveDate !== today) {
      profile.currentStreak = 1;
    }
    profile.lastActiveDate = today;
    if (profile.currentStreak > profile.longestStreak) {
      profile.longestStreak = profile.currentStreak;
    }
  }

  setProfile(profile);

  // Update analytics
  updateDailyAnalytics(task, xpGained);

  // Check for perfect day bonus
  const todayTasks = getTasksByDate(today);
  const allCompleted = todayTasks.length > 0 && todayTasks.every(t => t.status === 'completed');
  if (allCompleted && todayTasks.length >= 3) {
    profile.xp += 300;
    profile.categoryXP.discipline += 150;
    profile.categoryXP.consistency += 150;
    const recalc = calculateLevelAndRank(profile.xp);
    profile.level = recalc.level;
    profile.rank = recalc.rank;
    setProfile(profile);
  }

  const updatedTask = getTaskById(id)!;
  return { task: updatedTask, xpGained };
}

// ─── Backlog ─────────────────────────────────────────────────────

export function getBacklog(): BacklogItem[] {
  return get<BacklogItem[]>(KEYS.backlog, []);
}

export function addBacklogItem(item: Omit<BacklogItem, 'id' | 'createdAt' | 'completedLectures' | 'completedDPP' | 'completedRevision' | 'completedQuestions'>): BacklogItem {
  const newItem: BacklogItem = {
    ...item,
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    completedLectures: 0,
    completedDPP: 0,
    completedRevision: 0,
    completedQuestions: 0,
  };
  const items = getBacklog();
  items.push(newItem);
  set(KEYS.backlog, items);
  return newItem;
}

export function updateBacklogItem(id: string, updates: Partial<BacklogItem>): BacklogItem | null {
  const items = getBacklog();
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...updates };
  set(KEYS.backlog, items);
  return items[idx];
}

export function deleteBacklogItem(id: string): void {
  const items = getBacklog().filter(i => i.id !== id);
  set(KEYS.backlog, items);
}

export function getBacklogStats() {
  const items = getBacklog();
  let totalPending = 0;
  let totalCompleted = 0;
  let totalHours = 0;

  items.forEach(item => {
    const pLectures = item.pendingLectures - item.completedLectures;
    const pDPP = item.pendingDPP - item.completedDPP;
    const pRevision = item.pendingRevision - item.completedRevision;
    const pQuestions = item.pendingQuestions - item.completedQuestions;

    totalPending += pLectures + pDPP + pRevision + pQuestions;
    totalCompleted += item.completedLectures + item.completedDPP + item.completedRevision + item.completedQuestions;

    // Rough hour estimates
    totalHours += pLectures * 1.5 + pDPP * 1 + pRevision * 0.75 + pQuestions * 0.1;
  });

  const total = totalPending + totalCompleted;
  const percentage = total > 0 ? Math.round((totalCompleted / total) * 100) : 0;

  const dailyTarget = 4; // hours per day
  const daysToComplete = Math.ceil(totalHours / dailyTarget);
  const completionDate = new Date();
  completionDate.setDate(completionDate.getDate() + daysToComplete);

  let health: 'critical' | 'warning' | 'good' | 'excellent' = 'excellent';
  if (totalHours > 100) health = 'critical';
  else if (totalHours > 50) health = 'warning';
  else if (totalHours > 20) health = 'good';

  return {
    totalPending,
    totalCompleted,
    totalHours: Math.round(totalHours * 10) / 10,
    percentage,
    daysToComplete,
    completionDate: completionDate.toISOString().split('T')[0],
    dailyTarget,
    health,
    score: Math.max(0, 100 - Math.round(totalHours * 0.8)),
  };
}

// ─── Profile ─────────────────────────────────────────────────────

export function getProfile(): UserProfile {
  return get<UserProfile>(KEYS.profile, defaultProfile());
}

export function setProfile(profile: UserProfile): void {
  set(KEYS.profile, profile);
}

function calculateLevelAndRank(xp: number): { level: number; rank: string } {
  let level = 1;
  let xpNeeded = 500;
  let totalXPForLevel = 0;

  while (totalXPForLevel + xpNeeded <= xp && level < 100) {
    totalXPForLevel += xpNeeded;
    level += 1;
    xpNeeded = level * 500;
  }

  const ranks = [
    'Dormant', 'Awakened', 'Disciplined', 'Focused', 'Relentless',
    'Elite', 'Monster', 'Legend', 'Titan', 'Ascended',
  ];
  const rankIndex = Math.min(Math.floor((level - 1) / 10), 9);

  return { level, rank: ranks[rankIndex] };
}

export function getXPForNextLevel(level: number): number {
  return level * 500;
}

export function getXPProgress(profile: UserProfile): { current: number; needed: number; percentage: number } {
  let totalXPForCurrentLevel = 0;
  for (let l = 1; l < profile.level; l++) {
    totalXPForCurrentLevel += l * 500;
  }
  const xpInCurrentLevel = profile.xp - totalXPForCurrentLevel;
  const xpNeededForNext = profile.level * 500;

  return {
    current: xpInCurrentLevel,
    needed: xpNeededForNext,
    percentage: Math.min(100, Math.round((xpInCurrentLevel / xpNeededForNext) * 100)),
  };
}

// ─── Analytics ───────────────────────────────────────────────────

export function getAnalytics(): DailyAnalytics[] {
  return get<DailyAnalytics[]>(KEYS.analytics, []);
}

export function getTodayAnalytics(): DailyAnalytics {
  const today = new Date().toISOString().split('T')[0];
  const analytics = getAnalytics();
  const existing = analytics.find(a => a.date === today);
  if (existing) return existing;

  return {
    date: today,
    tasksCompleted: 0,
    tasksTotal: getTasksByDate(today).length,
    studyHours: 0,
    workoutCompleted: false,
    basketballCompleted: false,
    xpEarned: 0,
    momentumScore: 0,
    backlogReduction: 0,
  };
}

function updateDailyAnalytics(task: Task, xpGained: number): void {
  const today = new Date().toISOString().split('T')[0];
  const analytics = getAnalytics();
  let todayData = analytics.find(a => a.date === today);

  if (!todayData) {
    todayData = {
      date: today,
      tasksCompleted: 0,
      tasksTotal: getTasksByDate(today).length,
      studyHours: 0,
      workoutCompleted: false,
      basketballCompleted: false,
      xpEarned: 0,
      momentumScore: 0,
      backlogReduction: 0,
    };
    analytics.push(todayData);
  }

  todayData.tasksCompleted += 1;
  todayData.tasksTotal = Math.max(todayData.tasksTotal, getTasksByDate(today).length);
  todayData.xpEarned += xpGained;

  if (['lecture', 'dpp', 'revision'].includes(task.type)) {
    todayData.studyHours += task.duration / 60;
  }
  if (task.type === 'workout') todayData.workoutCompleted = true;
  if (task.type === 'basketball') todayData.basketballCompleted = true;

  // Momentum score
  todayData.momentumScore = calculateMomentumScore(todayData);

  set(KEYS.analytics, analytics);
}

function calculateMomentumScore(day: DailyAnalytics): number {
  let score = 0;
  if (day.tasksTotal > 0) {
    score += (day.tasksCompleted / day.tasksTotal) * 40;
  }
  score += Math.min(day.studyHours * 5, 30);
  if (day.workoutCompleted) score += 15;
  if (day.basketballCompleted) score += 10;
  score += day.backlogReduction * 5;
  return Math.min(100, Math.round(score));
}

export function getWeeklyAnalytics(): DailyAnalytics[] {
  const analytics = getAnalytics();
  const today = new Date();
  const weekAgo = new Date(today.getTime() - 7 * 86400000);
  return analytics.filter(a => new Date(a.date) >= weekAgo);
}

export function getMonthlyAnalytics(): DailyAnalytics[] {
  const analytics = getAnalytics();
  const today = new Date();
  const monthAgo = new Date(today.getTime() - 30 * 86400000);
  return analytics.filter(a => new Date(a.date) >= monthAgo);
}

// ─── Focus Sessions ──────────────────────────────────────────────

export function getSessions(): FocusSession[] {
  return get<FocusSession[]>(KEYS.sessions, []);
}

export function startFocusSession(taskId: string, taskTitle: string, duration: number): FocusSession {
  const session: FocusSession = {
    id: uuidv4(),
    taskId,
    taskTitle,
    startTime: new Date().toISOString(),
    duration,
    completed: false,
  };
  const sessions = getSessions();
  sessions.push(session);
  set(KEYS.sessions, sessions);
  return session;
}

export function completeFocusSession(sessionId: string): void {
  const sessions = getSessions();
  const idx = sessions.findIndex(s => s.id === sessionId);
  if (idx !== -1) {
    sessions[idx].completed = true;
    sessions[idx].endTime = new Date().toISOString();
    const start = new Date(sessions[idx].startTime).getTime();
    sessions[idx].actualDuration = Math.round((Date.now() - start) / 60000);
    set(KEYS.sessions, sessions);
  }
}

// ─── Settings ────────────────────────────────────────────────────

export function getSettings(): UserSettings {
  return get<UserSettings>(KEYS.settings, defaultSettings());
}

export function setSettings(settings: UserSettings): void {
  set(KEYS.settings, settings);
}

// ─── Seed Data ───────────────────────────────────────────────────

export function seedDemoData(): void {
  if (getTasks().length > 0) return; // Already seeded

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  // Sample tasks
  const sampleTasks: Omit<Task, 'id' | 'createdAt' | 'xpValue'>[] = [
    {
      title: 'Electrostatics Lecture 23',
      type: 'lecture',
      priority: 'high',
      duration: 90,
      category: 'Physics',
      deadline: today,
      status: 'pending',
      energyLevel: 'high',
      scheduledDate: today,
      scheduledTime: '09:00',
      recurring: 'none',
    },
    {
      title: 'Chemical Kinetics DPP',
      type: 'dpp',
      priority: 'medium',
      duration: 60,
      category: 'Chemistry',
      deadline: today,
      status: 'pending',
      energyLevel: 'medium',
      scheduledDate: today,
      scheduledTime: '11:00',
      recurring: 'none',
    },
    {
      title: 'Gym Workout',
      type: 'workout',
      priority: 'high',
      duration: 90,
      category: 'Fitness',
      deadline: today,
      status: 'pending',
      energyLevel: 'high',
      scheduledDate: today,
      scheduledTime: '17:00',
      recurring: 'daily',
    },
    {
      title: 'Basketball Practice',
      type: 'basketball',
      priority: 'medium',
      duration: 60,
      category: 'Fitness',
      deadline: today,
      status: 'pending',
      energyLevel: 'medium',
      scheduledDate: today,
      scheduledTime: '19:00',
      recurring: 'daily',
    },
    {
      title: 'Integration Revision',
      type: 'revision',
      priority: 'medium',
      duration: 45,
      category: 'Mathematics',
      deadline: tomorrow,
      status: 'pending',
      energyLevel: 'medium',
      scheduledDate: tomorrow,
      scheduledTime: '10:00',
      recurring: 'none',
    },
  ];

  sampleTasks.forEach(t => addTask(t));

  // Sample backlog
  const sampleBacklog: Omit<BacklogItem, 'id' | 'createdAt' | 'completedLectures' | 'completedDPP' | 'completedRevision' | 'completedQuestions'>[] = [
    {
      chapter: 'Electrostatics',
      subject: 'Physics',
      pendingLectures: 8,
      pendingDPP: 10,
      pendingRevision: 3,
      pendingQuestions: 50,
    },
    {
      chapter: 'Chemical Kinetics',
      subject: 'Chemistry',
      pendingLectures: 5,
      pendingDPP: 6,
      pendingRevision: 2,
      pendingQuestions: 30,
    },
    {
      chapter: 'Integration',
      subject: 'Mathematics',
      pendingLectures: 6,
      pendingDPP: 8,
      pendingRevision: 4,
      pendingQuestions: 40,
    },
  ];

  sampleBacklog.forEach(b => addBacklogItem(b));

  // Sample analytics (past 7 days)
  const analytics: DailyAnalytics[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
    const completed = Math.floor(Math.random() * 4) + 1;
    analytics.push({
      date,
      tasksCompleted: completed,
      tasksTotal: completed + Math.floor(Math.random() * 2),
      studyHours: Math.round((Math.random() * 5 + 2) * 10) / 10,
      workoutCompleted: Math.random() > 0.3,
      basketballCompleted: Math.random() > 0.5,
      xpEarned: completed * 80 + Math.floor(Math.random() * 100),
      momentumScore: Math.floor(Math.random() * 40) + 50,
      backlogReduction: Math.floor(Math.random() * 3),
    });
  }
  set(KEYS.analytics, analytics);

  // Set profile with some XP
  const profile = defaultProfile();
  profile.xp = 2750;
  profile.level = 3;
  profile.rank = 'Dormant';
  profile.currentStreak = 5;
  profile.longestStreak = 5;
  profile.totalTasksCompleted = 28;
  profile.totalStudyHours = 42;
  profile.totalWorkouts = 12;
  profile.lastActiveDate = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  profile.categoryXP = {
    academics: 1200,
    fitness: 600,
    discipline: 400,
    consistency: 250,
    creation: 150,
    knowledge: 150,
  };
  setProfile(profile);
}

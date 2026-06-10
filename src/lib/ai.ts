import { getSettings, getTasks, getBacklog, getProfile, getBacklogStats, type Task } from './store';

// ─── AI Service ──────────────────────────────────────────────────

async function callGemini(prompt: string): Promise<string> {
  const settings = getSettings();
  const apiKey = settings.geminiApiKey;

  if (!apiKey) {
    throw new Error('No Gemini API key configured');
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function callOpenAI(prompt: string): Promise<string> {
  const settings = getSettings();
  const apiKey = settings.openaiApiKey;

  if (!apiKey) {
    throw new Error('No OpenAI API key configured');
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2048,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callAI(prompt: string): Promise<string> {
  const settings = getSettings();

  // Try Gemini first
  if (settings.geminiApiKey) {
    try {
      return await callGemini(prompt);
    } catch (e) {
      console.warn('Gemini failed, trying OpenAI fallback:', e);
    }
  }

  // Fallback to OpenAI
  if (settings.openaiApiKey) {
    return await callOpenAI(prompt);
  }

  throw new Error('No AI API key configured');
}

// ─── AI Features ─────────────────────────────────────────────────

export async function getDailyBriefing(): Promise<string> {
  const profile = getProfile();
  const today = new Date().toISOString().split('T')[0];
  const todayTasks = getTasks().filter(t => t.scheduledDate === today);
  const backlogStats = getBacklogStats();
  const pendingTasks = todayTasks.filter(t => t.status === 'pending');

  const prompt = `You are a personal execution coach. Be direct and motivating. No fluff.

Current stats:
- Streak: ${profile.currentStreak} days
- Level: ${profile.level} (${profile.rank})
- Today's tasks: ${todayTasks.length} total, ${pendingTasks.length} pending
- Backlog: ${backlogStats.totalPending} items, ~${backlogStats.totalHours}h remaining
- Study hours total: ${Math.round(profile.totalStudyHours)}h
- Workouts total: ${profile.totalWorkouts}

Give a brief daily briefing in 2-3 short sentences. Be specific about numbers. Motivate but don't be cheesy. Focus on what matters today.`;

  try {
    return await callAI(prompt);
  } catch {
    return getLocalBriefing(profile, pendingTasks, backlogStats);
  }
}

function getLocalBriefing(
  profile: ReturnType<typeof getProfile>,
  pendingTasks: Task[],
  backlogStats: ReturnType<typeof getBacklogStats>
): string {
  const parts: string[] = [];

  if (pendingTasks.length > 0) {
    parts.push(`${pendingTasks.length} tasks waiting. Start with "${pendingTasks[0].title}".`);
  } else {
    parts.push('No tasks scheduled. Time to plan your day.');
  }

  if (profile.currentStreak >= 3) {
    parts.push(`${profile.currentStreak}-day streak. Don't break it.`);
  }

  if (backlogStats.totalPending > 0) {
    parts.push(`${backlogStats.totalPending} backlog items remaining (~${backlogStats.totalHours}h).`);
  }

  return parts.join(' ');
}

export async function parseNaturalLanguageTask(input: string): Promise<Partial<Task> | null> {
  const prompt = `Parse this task description into structured data. Return ONLY valid JSON, no markdown.

Input: "${input}"

Return JSON with these fields:
{
  "title": "task title",
  "type": "lecture|dpp|revision|workout|basketball|custom",
  "priority": "low|medium|high|critical",
  "duration": 60,
  "category": "subject or category",
  "scheduledDate": "YYYY-MM-DD",
  "scheduledTime": "HH:mm",
  "recurring": "none|daily|weekly",
  "energyLevel": "low|medium|high"
}

Today is ${new Date().toISOString().split('T')[0]}. Infer type from keywords. If time mentioned use 24h format. Default duration 60min.`;

  try {
    const response = await callAI(prompt);
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  } catch {
    return parseTaskLocally(input);
  }
}

function parseTaskLocally(input: string): Partial<Task> | null {
  const lower = input.toLowerCase();
  const today = new Date();

  let type: Task['type'] = 'custom';
  if (lower.includes('lecture')) type = 'lecture';
  else if (lower.includes('dpp')) type = 'dpp';
  else if (lower.includes('revision') || lower.includes('revise')) type = 'revision';
  else if (lower.includes('gym') || lower.includes('workout')) type = 'workout';
  else if (lower.includes('basketball')) type = 'basketball';

  let scheduledDate = today.toISOString().split('T')[0];
  if (lower.includes('tomorrow')) {
    scheduledDate = new Date(today.getTime() + 86400000).toISOString().split('T')[0];
  }

  const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  for (const day of dayNames) {
    if (lower.includes(day)) {
      const currentDay = today.getDay();
      const targetDay = dayNames.indexOf(day) + 1;
      const daysAhead = (targetDay - currentDay + 7) % 7 || 7;
      const targetDate = new Date(today.getTime() + daysAhead * 86400000);
      scheduledDate = targetDate.toISOString().split('T')[0];
    }
  }

  // Extract time
  const timeMatch = input.match(/(\d{1,2})\s*(?::(\d{2}))?\s*(am|pm)/i);
  let scheduledTime: string | undefined;
  if (timeMatch) {
    let hours = parseInt(timeMatch[1]);
    const minutes = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
    if (timeMatch[3].toLowerCase() === 'pm' && hours < 12) hours += 12;
    if (timeMatch[3].toLowerCase() === 'am' && hours === 12) hours = 0;
    scheduledTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  const recurring: Task['recurring'] = lower.includes('daily') ? 'daily' : lower.includes('weekly') ? 'weekly' : 'none';

  // Clean title
  let title = input
    .replace(/\b(tomorrow|today|daily|weekly)\b/gi, '')
    .replace(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi, '')
    .replace(/\d{1,2}\s*(?::\d{2})?\s*(?:am|pm)/gi, '')
    .replace(/\bat\b/gi, '')
    .trim()
    .replace(/\s+/g, ' ');

  if (!title) title = input;

  return {
    title,
    type,
    priority: type === 'workout' || type === 'basketball' ? 'high' : 'medium',
    duration: type === 'lecture' ? 90 : type === 'workout' ? 90 : 60,
    category: type === 'workout' || type === 'basketball' ? 'Fitness' : 'Study',
    scheduledDate,
    scheduledTime,
    recurring,
    energyLevel: type === 'workout' ? 'high' : 'medium',
    deadline: scheduledDate,
    status: 'pending' as const,
  };
}

export async function parsePromptImport(text: string): Promise<Partial<Task>[]> {
  const prompt = `Parse this schedule/plan into individual tasks. Return ONLY a valid JSON array, no markdown.

Input:
${text}

Today is ${new Date().toISOString().split('T')[0]}.

Return array of objects, each with:
{
  "title": "task title",
  "type": "lecture|dpp|revision|workout|basketball|custom",
  "priority": "medium",
  "duration": 60,
  "category": "category",
  "scheduledDate": "YYYY-MM-DD",
  "scheduledTime": "HH:mm",
  "recurring": "none",
  "energyLevel": "medium"
}`;

  try {
    const response = await callAI(prompt);
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return [];
  } catch {
    return [];
  }
}

export async function generateRecoveryPlan(): Promise<string> {
  const backlog = getBacklog();
  const stats = getBacklogStats();
  const profile = getProfile();

  const prompt = `You are a study recovery plan expert. Be direct and actionable.

Backlog status:
${backlog.map(b => `- ${b.chapter} (${b.subject}): ${b.pendingLectures - b.completedLectures} lectures, ${b.pendingDPP - b.completedDPP} DPP, ${b.pendingQuestions - b.completedQuestions} questions pending`).join('\n')}

Total: ${stats.totalPending} items, ~${stats.totalHours}h
Student study capacity: ~${getSettings().dailyStudyTarget}h/day
Current level: ${profile.level} (${profile.rank})

Create a brief recovery plan in 3-4 bullet points. Be specific with numbers and timeline. Which chapters to prioritize and why.`;

  try {
    return await callAI(prompt);
  } catch {
    return `Focus on chapters with most pending items first. At ${stats.dailyTarget}h/day, you can clear the backlog in ~${stats.daysToComplete} days. Start with highest-priority subjects.`;
  }
}

export function hasAIKey(): boolean {
  const settings = getSettings();
  return !!(settings.geminiApiKey || settings.openaiApiKey);
}

import { format, isToday, isTomorrow, isPast, addDays, differenceInDays } from 'date-fns';

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  return format(date, 'MMM d');
}

export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  return `${Math.round(hours * 10) / 10}h`;
}

export function isOverdue(deadline: string): boolean {
  return isPast(new Date(deadline)) && !isToday(new Date(deadline));
}

export function daysFromNow(dateStr: string): number {
  return differenceInDays(new Date(dateStr), new Date());
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return 'Night owl';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Night owl';
}

export function getMotivationalMessage(streak: number, completion: number): string {
  if (completion >= 100) return 'Perfect day! You\'re unstoppable.';
  if (completion >= 80) return 'Almost there. Push through.';
  if (completion >= 50) return 'Halfway done. Keep the momentum.';
  if (streak >= 10) return `${streak} day streak! Don't break it.`;
  if (streak >= 5) return 'Building momentum. Stay locked in.';
  if (streak >= 3) return 'Consistency building. Keep going.';
  return 'Start strong. Execute now.';
}

export function getEnergyColor(level: string): string {
  switch (level) {
    case 'high': return '#10b981';
    case 'medium': return '#f59e0b';
    case 'low': return '#ef4444';
    default: return '#71717a';
  }
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'critical': return '#ef4444';
    case 'high': return '#f59e0b';
    case 'medium': return '#3b82f6';
    case 'low': return '#71717a';
    default: return '#71717a';
  }
}

export function getTypeIcon(type: string): string {
  switch (type) {
    case 'lecture': return '📖';
    case 'dpp': return '📝';
    case 'revision': return '🔄';
    case 'workout': return '💪';
    case 'basketball': return '🏀';
    default: return '📋';
  }
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function getNextDays(count: number): string[] {
  const days: string[] = [];
  for (let i = 0; i < count; i++) {
    days.push(format(addDays(new Date(), i), 'yyyy-MM-dd'));
  }
  return days;
}

export const RANK_COLORS: Record<string, string> = {
  'Dormant': '#71717a',
  'Awakened': '#a78bfa',
  'Disciplined': '#60a5fa',
  'Focused': '#34d399',
  'Relentless': '#fbbf24',
  'Elite': '#f97316',
  'Monster': '#ef4444',
  'Legend': '#ec4899',
  'Titan': '#8b5cf6',
  'Ascended': '#ffffff',
};

export const RANKS = [
  'Dormant', 'Awakened', 'Disciplined', 'Focused', 'Relentless',
  'Elite', 'Monster', 'Legend', 'Titan', 'Ascended',
];

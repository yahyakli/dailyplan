import type { Badge, BadgeId, Plan } from './types'
import { calculateXP } from './scoring'

const definitions: Array<[BadgeId, string, string, string]> = [
  ['first_plan', 'First Plan', 'Create your first plan', 'Calendar'],
  ['streak_3', 'Three Days', 'Plan for three days in a row', 'Flame'],
  ['streak_7', 'One Week', 'Plan for seven days in a row', 'Flame'],
  ['streak_14', 'Two Weeks', 'Plan for fourteen days in a row', 'Flame'],
  ['streak_30', 'One Month', 'Plan for thirty days in a row', 'Flame'],
  ['plans_10', '10 Plans', 'Create ten plans', 'ClipboardList'],
  ['plans_30', '30 Plans', 'Create thirty plans', 'ClipboardList'],
  ['plans_50', '50 Plans', 'Create fifty plans', 'ClipboardList'],
  ['plans_100', '100 Plans', 'Create one hundred plans', 'ClipboardList'],
  ['perfect_day', 'Perfect Day', 'Complete every task in a plan', 'Trophy'],
  ['perfect_week', 'Perfect Week', 'Complete seven perfect days', 'Trophy'],
  ['early_bird', 'Early Bird', 'Start early', 'Sun'],
  ['night_owl', 'Night Owl', 'Plan late', 'Moon'],
  ['deep_focus', 'Deep Focus', 'Complete focused work', 'Target'],
  ['variety', 'Variety', 'Use different task categories', 'Sparkles'],
  ['weekend_warrior', 'Weekend Warrior', 'Plan on a weekend', 'Award'],
]
export const BADGES = Object.fromEntries(definitions.map(([id, label, description, iconName]) =>
  [id, { id, label, description, iconName }])) as Record<BadgeId, Badge>

export const BADGE_CATEGORIES: Record<string, { label: string; ids: BadgeId[] }> = {
  plans: { label: 'Plans', ids: ['first_plan', 'plans_10', 'plans_30', 'plans_50', 'plans_100'] },
  streaks: { label: 'Streaks', ids: ['streak_3', 'streak_7', 'streak_14', 'streak_30'] },
  milestones: { label: 'Milestones', ids: ['perfect_day', 'perfect_week', 'early_bird', 'night_owl', 'deep_focus', 'variety', 'weekend_warrior'] },
}

type BadgeStats = { allTimePlans: number; currentStreak: number; perfectDaysInARow: number }
export function getBadgeProgress(id: BadgeId, stats: BadgeStats) {
  let current = 0
  let target = 1
  if (id === 'first_plan') current = stats.allTimePlans
  else if (id.startsWith('plans_')) { target = Number(id.slice(6)); current = stats.allTimePlans }
  else if (id.startsWith('streak_')) { target = Number(id.slice(7)); current = stats.currentStreak }
  else if (id === 'perfect_week') { target = 7; current = stats.perfectDaysInARow }
  return { current: Math.min(current, target), target, percentage: Math.min(100, Math.round(current / target * 100)) }
}

export function checkNewBadges(plan: Plan, count: number, streak: number, existing: BadgeId[], perfectDays: number): Badge[] {
  const earned = (Object.keys(BADGES) as BadgeId[]).filter(id => {
    if (existing.includes(id)) return false
    if (id === 'perfect_day') return plan.blocks.length > 0 && plan.blocks.every(b => b.status === 'completed' || b.status === 'done')
    if (id === 'perfect_week') return perfectDays >= 7
    if (id === 'first_plan' || id.startsWith('plans_') || id.startsWith('streak_')) {
      return getBadgeProgress(id, { allTimePlans: count, currentStreak: streak, perfectDaysInARow: perfectDays }).percentage >= 100
    }
    return false
  })
  return earned.map(id => BADGES[id])
}

export function updateStreak(lastDate: string | null | undefined) {
  const today = new Date()
  const date = today.toISOString().slice(0, 10)
  const yesterday = new Date(today.getTime() - 86400000).toISOString().slice(0, 10)
  return lastDate === date ? { currentStreak: 0, increment: false }
    : lastDate === yesterday ? { currentStreak: 1, increment: true }
    : { currentStreak: 1, increment: false }
}

export function calculatePoints(plan: Plan, count: number, streak: number) {
  const breakdown = [calculateXP('plan_created')]
  if (count === 0) breakdown.push({ xp: 20, reason: 'First plan' })
  for (const block of plan.blocks) {
    if (block.status === 'completed' || block.status === 'done') breakdown.push(calculateXP('task_complete', { priority: block.priority }))
  }
  if (streak > 0) breakdown.push(calculateXP('streak_day', { streakDays: streak }))
  return { total: breakdown.reduce((sum, item) => sum + item.xp, 0), breakdown: breakdown.map(item => ({ reason: item.reason, points: item.xp })) }
}

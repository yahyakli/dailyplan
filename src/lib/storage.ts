import type { Plan } from './types'
import { normalizePlan } from './planAdapter'

const PREFIX = 'dailyplan:plan:'
const COUNT = 'dailyplan:guestcount'

export function savePlanLocally(plan: Plan): void {
  // A plan has one stable local entry per day. Repeated progress updates replace it.
  const key = `${PREFIX}${plan.date}:current`
  const exists = localStorage.getItem(key) !== null
  localStorage.setItem(key, JSON.stringify({ ...plan, createdAt: plan.createdAt ?? new Date().toISOString() }))
  if (!exists) localStorage.setItem(COUNT, String(getGuestPlanCount() + 1))
}

function readPlan(key: string): Plan | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? normalizePlan(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function getPlanByDate(date: string): Plan | null {
  if (typeof window === 'undefined') return null
  const current = readPlan(`${PREFIX}${date}:current`)
  if (current) return current
  const keys = Object.keys(localStorage)
    .filter(key => key.startsWith(`${PREFIX}${date}:`))
    .sort().reverse()
  for (const key of keys) {
    const plan = readPlan(key)
    if (plan) return plan
  }
  return null
}

export function getRecentPlans(limit = 7): Plan[] {
  if (typeof window === 'undefined') return []
  const dates = [...new Set(Object.keys(localStorage)
    .filter(key => key.startsWith(PREFIX))
    .map(key => key.slice(PREFIX.length).split(':')[0]))]
    .sort().reverse()
  return dates.map(getPlanByDate).filter((plan): plan is Plan => plan !== null).slice(0, limit)
}

export function getGuestPlanCount(): number {
  if (typeof window === 'undefined') return 0
  const count = Number(localStorage.getItem(COUNT) ?? 0)
  return Number.isFinite(count) ? count : 0
}

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

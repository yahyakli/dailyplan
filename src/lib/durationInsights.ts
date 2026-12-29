export interface DurationObservation {
  category: string
  planned: number
  actual: number
}

export interface DurationInsight {
  category: string
  samples: number
  averagePlanned: number
  averageActual: number
  suggestedMinutes: number | null
}

export function summarizeDurations(observations: DurationObservation[]): DurationInsight[] {
  const groups = new Map<string, { count: number; planned: number; actual: number }>()
  for (const item of observations) {
    if (!Number.isFinite(item.planned) || !Number.isFinite(item.actual) || item.planned <= 0 || item.actual <= 0) continue
    const category = item.category || 'personal'
    const group = groups.get(category) ?? { count: 0, planned: 0, actual: 0 }
    group.count++
    group.planned += item.planned
    group.actual += item.actual
    groups.set(category, group)
  }
  return [...groups.entries()].map(([category, group]) => ({
    category,
    samples: group.count,
    averagePlanned: Math.round(group.planned / group.count),
    averageActual: Math.round(group.actual / group.count * 10) / 10,
    suggestedMinutes: group.count >= 3 ? Math.max(5, Math.round(group.actual / group.count / 5) * 5) : null,
  })).sort((a, b) => b.samples - a.samples || a.category.localeCompare(b.category))
}

export function plannedMinutes(start: string, end: string): number {
  const parse = (value: string) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN
    const [h, m] = value.split(':').map(Number)
    return h * 60 + m
  }
  return parse(end) - parse(start)
}

export interface PilotRecord {
  participant: number
  createdPlan: boolean
  replanned: boolean
  completedTask: boolean
  usefulness: number
  daysUsed: number | null
  timingHelpful: boolean | null
  consent: true
}

export function summarizePilot(records: PilotRecord[]) {
  const followups = records.filter(r => r.daysUsed !== null)
  return {
    participants: records.length,
    createdPlans: records.filter(r => r.createdPlan).length,
    replanned: records.filter(r => r.replanned).length,
    completedTasks: records.filter(r => r.completedTask).length,
    averageUsefulness: records.length ? Math.round(records.reduce((sum, r) => sum + r.usefulness, 0) / records.length * 10) / 10 : null,
    followups: followups.length,
    repeatUsers: followups.filter(r => (r.daysUsed ?? 0) >= 2).length,
    timingResponses: records.filter(r => r.timingHelpful !== null).length,
    timingHelpful: records.filter(r => r.timingHelpful === true).length,
  }
}

export function isPilotRecord(value: unknown): value is PilotRecord {
  if (!value || typeof value !== 'object') return false
  const r = value as Record<string, unknown>
  return Number.isInteger(r.participant) && Number(r.participant) >= 1 && Number(r.participant) <= 5 &&
    typeof r.createdPlan === 'boolean' && typeof r.replanned === 'boolean' && typeof r.completedTask === 'boolean' &&
    Number.isInteger(r.usefulness) && Number(r.usefulness) >= 1 && Number(r.usefulness) <= 5 &&
    (r.daysUsed === null || (Number.isInteger(r.daysUsed) && Number(r.daysUsed) >= 0 && Number(r.daysUsed) <= 7)) &&
    (r.timingHelpful === null || typeof r.timingHelpful === 'boolean') && r.consent === true
}

export function pilotCsv(records: PilotRecord[]): string {
  const fields = ['participant', 'createdPlan', 'replanned', 'completedTask', 'usefulness', 'daysUsed', 'timingHelpful', 'consent'] as const
  return [fields.join(','), ...records.map(record => fields.map(key => String(record[key] ?? '')).join(','))].join('\n')
}

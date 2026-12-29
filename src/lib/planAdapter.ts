import type { Block, Plan } from './types'

// Accept the API shape and older locally saved plans at the application boundary.
export function normalizePlan(value: unknown): Plan {
  if (!value || typeof value !== 'object') throw new Error('Invalid plan')
  const data = value as Record<string, unknown>
  const dateValue = data.date ?? data.planDate
  const date = typeof dateValue === 'string' ? dateValue.slice(0, 10) : ''
  const blocks = data.blocks ?? data.tasks
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(blocks)) {
    throw new Error('Invalid plan')
  }
  return {
    _id: typeof data._id === 'string' ? data._id : undefined,
    title: String(data.title ?? 'Daily plan'),
    braindump: String(data.braindump ?? ''),
    date,
    startTime: String(data.startTime ?? '08:00'),
    endTime: String(data.endTime ?? '17:00'),
    contextTags: Array.isArray(data.contextTags) ? data.contextTags as string[] : [],
    blocks: (blocks as Block[]).map(block => ({
      ...block,
      status: block.status === 'todo' ? 'pending' : block.status === 'done' ? 'completed' : block.status,
    })),
    overflow: Array.isArray(data.overflow) ? data.overflow as string[] : [],
    insight: typeof (data.insight ?? data.aiTip) === 'string' ? String(data.insight ?? data.aiTip) : undefined,
    status: ['draft', 'active', 'completed', 'missed'].includes(String(data.status)) ? data.status as Plan['status'] : 'draft',
    totalXPEarned: Number(data.totalXPEarned ?? 0),
    completionRate: Number(data.completionRate ?? 0),
    isGuestPlan: Boolean(data.isGuestPlan),
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
  }
}

import type { Block, Plan, Priority } from './types'

export interface FixedCommitment {
  title: string
  startTime: string
  endTime: string
}

export interface PlanningTask {
  title: string
  durationMin: number
  priority: Block['priority']
  category?: string
  description?: string
  xpValue?: number
}

function minutes(time: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Invalid time')
  const [hours, mins] = time.split(':').map(Number)
  return hours * 60 + mins
}

function clock(value: number): string {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

export function parsePlanningTasks(text: string): PlanningTask[] {
  return text.split(/\r?\n/).map(line => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean).map(line => {
      const priorityMatch = line.match(/^\[(low|medium|high|critical)\]\s*/i)
      const priority = (priorityMatch?.[1].toLowerCase() ?? 'medium') as Priority | 'critical'
      const rest = priorityMatch ? line.slice(priorityMatch[0].length) : line
      const durationMatch = rest.match(/\s*\((\d+)\s*(?:m|min|minutes)\)\s*$/i)
      return {
        title: (durationMatch ? rest.slice(0, durationMatch.index) : rest).trim(),
        durationMin: durationMatch ? Number(durationMatch[1]) : 30,
        priority, category: 'personal',
      }
    }).filter(task => task.title.length > 0)
}

export function scheduleTasks(input: {
  tasks: PlanningTask[]
  fixed?: FixedCommitment[]
  startTime: string
  endTime: string
}): { blocks: Block[]; overflow: string[] } {
  const start = minutes(input.startTime)
  const end = minutes(input.endTime)
  if (end <= start) throw new Error('End time must be after start time')
  const blocks: Block[] = []
  const occupied: Array<[number, number]> = []
  for (const item of input.fixed ?? []) {
    const a = minutes(item.startTime)
    const b = minutes(item.endTime)
    if (!item.title.trim() || a < start || b > end || b <= a || occupied.some(([x, y]) => a < y && x < b)) {
      throw new Error('Fixed commitments must fit the window without overlapping')
    }
    occupied.push([a, b])
    blocks.push({ title: item.title.trim(), startTime: item.startTime, endTime: item.endTime,
      durationMin: b - a, priority: 'high', category: 'personal', status: 'pending',
      fixed: true, xpValue: 10, order: blocks.length })
  }
  const rank = { critical: 0, high: 1, medium: 2, low: 3 }
  const tasks = input.tasks.map((task, index) => ({ ...task, index }))
    .sort((a, b) => rank[a.priority] - rank[b.priority] || a.index - b.index)
  const overflow: string[] = []
  for (const task of tasks) {
    const duration = task.durationMin
    if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {
      overflow.push(task.title)
      continue
    }
    let cursor = start
    for (const [a, b] of [...occupied].sort((x, y) => x[0] - y[0])) {
      if (cursor + duration <= a - 10) break
      if (cursor < b + 10 && cursor + duration > a - 10) cursor = b + 10
    }
    if (cursor + duration > end) { overflow.push(task.title); continue }
    occupied.push([cursor, cursor + duration])
    blocks.push({ title: task.title, description: task.description, startTime: clock(cursor),
      endTime: clock(cursor + duration), durationMin: duration, category: task.category ?? 'personal',
      priority: task.priority, status: 'pending', xpValue: task.xpValue ?? 10, order: blocks.length })
  }
  blocks.sort((a, b) => a.startTime.localeCompare(b.startTime))
  return { blocks: blocks.map((block, order) => ({ ...block, order })), overflow }
}

export function createLocalPlan(input: {
  tasks: string
  date: string
  startTime: string
  endTime: string
  contextTags: string[]
  fixed?: FixedCommitment[]
}): Plan {
  const result = scheduleTasks({ tasks: parsePlanningTasks(input.tasks), fixed: input.fixed,
    startTime: input.startTime, endTime: input.endTime })
  return {
    title: 'Daily plan', braindump: input.tasks, date: input.date,
    startTime: input.startTime, endTime: input.endTime, contextTags: input.contextTags,
    blocks: result.blocks.map((block, index) => ({ ...block, id: `local-${input.date}-${index}` })),
    overflow: result.overflow, status: 'draft', totalXPEarned: 0, completionRate: 0, isGuestPlan: true,
  }
}

import type { Block, Plan } from './types'

function minutes(time: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Invalid time')
  const [hours, mins] = time.split(':').map(Number)
  return hours * 60 + mins
}

function clock(value: number): string {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

// Each line is a task. An optional suffix such as "(45m)" sets its duration.
export function createLocalPlan(input: {
  tasks: string
  date: string
  startTime: string
  endTime: string
  contextTags: string[]
}): Plan {
  let cursor = minutes(input.startTime)
  const end = minutes(input.endTime)
  if (end <= cursor) throw new Error('End time must be after start time')
  const blocks: Block[] = []
  const overflow: string[] = []
  const lines = input.tasks.split(/\r?\n/).map(line => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean)
  for (const line of lines) {
    const match = line.match(/\s*\((\d+)\s*(?:m|min|minutes)\)\s*$/i)
    const title = (match ? line.slice(0, match.index) : line).trim()
    const duration = match ? Number(match[1]) : 30
    if (!title) continue
    if (duration < 1 || duration > 1440 || cursor + duration > end) {
      overflow.push(title)
      continue
    }
    blocks.push({
      id: `local-${input.date}-${blocks.length}`,
      title,
      startTime: clock(cursor),
      endTime: clock(cursor + duration),
      durationMin: duration,
      category: 'personal',
      priority: 'medium',
      status: 'pending',
      xpValue: 10,
      order: blocks.length,
    })
    cursor += duration + 10
  }
  return {
    title: 'Daily plan', braindump: input.tasks, date: input.date,
    startTime: input.startTime, endTime: input.endTime, contextTags: input.contextTags,
    blocks, overflow, status: 'draft', totalXPEarned: 0, completionRate: 0, isGuestPlan: true,
  }
}

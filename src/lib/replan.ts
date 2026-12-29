import type { Block, Plan } from './types'

function parseClock(value: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Invalid time')
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function formatClock(value: number): string {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

// Keep array indices stable because account progress is keyed by block index.
export function replanRemaining(plan: Plan, from: string, fixedIndices: number[], protectedIndices: number[], reserved: Array<{ startTime: string; endTime: string }> = []) {
  const start = Math.max(parseClock(from), parseClock(plan.startTime))
  const end = parseClock(plan.endTime)
  if (start >= end) throw new Error('Start must be before the end of the day')
  const fixed = new Set(fixedIndices)
  const protectedSet = new Set(protectedIndices)
  const blocks: Block[] = plan.blocks.map((block, index) => ({ ...block, fixed: fixed.has(index) }))
  const occupied: Array<[number, number]> = reserved.map(slot => [parseClock(slot.startTime), parseClock(slot.endTime)])
  const movable: number[] = []
  blocks.forEach((block, index) => {
    const a = parseClock(block.startTime)
    const b = parseClock(block.endTime)
    if (b <= a) throw new Error('Invalid block duration')
    if (fixed.has(index) || protectedSet.has(index) || ['completed', 'done', 'skipped', 'in_progress'].includes(block.status)) {
      occupied.push([a, b])
    } else {
      movable.push(index)
    }
  })
  let cursor = start
  const unplaced: number[] = []
  for (const index of movable) {
    const block = blocks[index]
    const duration = parseClock(block.endTime) - parseClock(block.startTime)
    let candidate = cursor
    for (const [a, b] of [...occupied].sort((x, y) => x[0] - y[0])) {
      if (candidate + duration <= a) break
      if (candidate < b && candidate + duration > a) candidate = b
    }
    if (candidate + duration > end) {
      unplaced.push(index)
      continue
    }
    blocks[index] = { ...block, startTime: formatClock(candidate), endTime: formatClock(candidate + duration), durationMin: duration }
    occupied.push([candidate, candidate + duration])
    cursor = candidate + duration + 10
  }
  return { blocks, unplaced }
}

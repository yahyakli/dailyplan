import test from 'node:test'
import assert from 'node:assert/strict'
import { createLocalPlan } from '../src/lib/localPlanner.ts'

const input = {
  tasks: 'Read (45m)\nEmail (15m)\nGroceries',
  date: '2026-12-28',
  startTime: '09:00',
  endTime: '10:30',
  contextTags: [],
}

test('schedules tasks with breaks and retains overflow', () => {
  const plan = createLocalPlan(input)
  assert.deepEqual(plan.blocks.map(b => [b.title, b.startTime, b.endTime]), [
    ['Read', '09:00', '09:45'],
    ['Email', '09:55', '10:10'],
  ])
  assert.deepEqual(plan.overflow, ['Groceries'])
  assert.equal(plan.isGuestPlan, true)
})

test('uses default durations and rejects invalid windows', () => {
  const plan = createLocalPlan({ ...input, tasks: '- Read', endTime: '09:30' })
  assert.equal(plan.blocks[0].endTime, '09:30')
  assert.throws(() => createLocalPlan({ ...input, endTime: '08:00' }))
  assert.throws(() => createLocalPlan({ ...input, startTime: '25:00' }))
})

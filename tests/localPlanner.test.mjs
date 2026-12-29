import test from 'node:test'
import assert from 'node:assert/strict'
import { createLocalPlan, parsePlanningTasks, scheduleTasks } from '../src/lib/localPlanner.ts'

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

test('prioritizes explicit tasks and retains lower-priority overflow', () => {
  const plan = createLocalPlan({ ...input, tasks: '[low] Groceries (30m)\n[critical] Submit (45m)\n[high] Email (30m)', endTime: '10:00' })
  assert.deepEqual(plan.blocks.map(b => b.title), ['Submit'])
  assert.deepEqual(plan.overflow, ['Email', 'Groceries'])
  assert.equal(plan.blocks[0].priority, 'critical')
  assert.equal(parsePlanningTasks('Read')[0].durationMin, 30)
})

test('keeps fixed commitments and schedules around them', () => {
  const plan = createLocalPlan({ ...input, tasks: '[high] Read (30m)\nEmail (15m)',
    fixed: [{ title: 'Class', startTime: '09:40', endTime: '10:00' }], endTime: '11:00' })
  assert.deepEqual(plan.blocks.map(b => [b.title, b.startTime, b.endTime]), [
    ['Read', '09:00', '09:30'], ['Class', '09:40', '10:00'], ['Email', '10:10', '10:25'],
  ])
  assert.equal(plan.blocks[1].fixed, true)
  assert.throws(() => scheduleTasks({ tasks: [], startTime: '09:00', endTime: '11:00',
    fixed: [{ title: 'A', startTime: '09:30', endTime: '10:30' },
      { title: 'B', startTime: '10:00', endTime: '11:00' }] }))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizePlan } from '../src/lib/planAdapter.ts'

test('normalizes API dates and tasks for the schedule', () => {
  const plan = normalizePlan({
    planDate: '2026-12-28T00:00:00.000Z',
    tasks: [{ title: 'Read', startTime: '09:00', endTime: '09:30' }],
    aiTip: 'Take a break',
  })
  assert.equal(plan.date, '2026-12-28')
  assert.equal(plan.blocks[0].title, 'Read')
  assert.deepEqual(plan.overflow, [])
  assert.equal(plan.insight, 'Take a break')
})

test('preserves a locally saved plan', () => {
  const plan = normalizePlan({ date: '2026-12-28', blocks: [], status: 'active', overflow: ['Read'] })
  assert.equal(plan.status, 'active')
  assert.deepEqual(plan.overflow, ['Read'])
})

test('rejects malformed plans', () => {
  assert.throws(() => normalizePlan(null))
  assert.throws(() => normalizePlan({ date: 'invalid', tasks: [] }))
})

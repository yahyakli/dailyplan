import test from 'node:test'
import assert from 'node:assert/strict'
import { plannedMinutes, summarizeDurations } from '../src/lib/durationInsights.ts'

test('calculates planned duration and ignores invalid observations', () => {
  assert.equal(plannedMinutes('09:15', '10:00'), 45)
  assert.ok(Number.isNaN(plannedMinutes('bad', '10:00')))
  assert.deepEqual(summarizeDurations([{ category: 'work', planned: 0, actual: 20 }]), [])
})

test('suggests estimates only after three observations in a category', () => {
  const result = summarizeDurations([
    { category: 'work', planned: 30, actual: 40 },
    { category: 'work', planned: 30, actual: 45 },
    { category: 'work', planned: 30, actual: 50 },
    { category: 'admin', planned: 15, actual: 20 },
  ])
  assert.deepEqual(result[0], { category: 'work', samples: 3, averagePlanned: 30, averageActual: 45, suggestedMinutes: 45 })
  assert.equal(result[1].suggestedMinutes, null)
})

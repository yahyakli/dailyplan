import test from 'node:test'
import assert from 'node:assert/strict'
import { isPilotRecord, pilotCsv, summarizePilot } from '../src/lib/pilot.ts'

const record = { participant: 1, createdPlan: true, replanned: true, completedTask: true,
  usefulness: 4, daysUsed: null, timingHelpful: null, consent: true }

test('requires consent and valid anonymous responses', () => {
  assert.equal(isPilotRecord(record), true)
  assert.equal(isPilotRecord({ ...record, consent: false }), false)
  assert.equal(isPilotRecord({ ...record, participant: 6 }), false)
  assert.equal(isPilotRecord({ ...record, daysUsed: 8 }), false)
})

test('summarizes followups using answered responses and exports CSV', () => {
  const records = [record, { ...record, participant: 2, daysUsed: 3, timingHelpful: true }]
  const summary = summarizePilot(records)
  assert.equal(summary.participants, 2)
  assert.equal(summary.followups, 1)
  assert.equal(summary.repeatUsers, 1)
  assert.equal(summary.timingResponses, 1)
  assert.equal(summary.averageUsefulness, 4)
  assert.equal(pilotCsv(records).split('\n').length, 3)
})

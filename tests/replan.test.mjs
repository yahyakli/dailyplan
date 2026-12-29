import test from 'node:test'
import assert from 'node:assert/strict'
import { replanRemaining } from '../src/lib/replan.ts'

const block = (title, startTime, endTime, status = 'pending') => ({
  title, startTime, endTime, status, category: 'personal', priority: 'medium', xpValue: 10, order: 0,
})
const plan = {
  startTime: '09:00', endTime: '13:00',
  blocks: [
    block('Done', '09:00', '09:30', 'completed'),
    block('Read', '09:40', '10:10'),
    block('Class', '11:00', '12:00'),
    block('Email', '10:20', '10:50'),
  ],
}

test('preserves completed and fixed blocks and avoids reserved time', () => {
  const result = replanRemaining(plan, '10:15', [2], [], [{ startTime: '10:15', endTime: '10:30' }])
  assert.deepEqual(result.unplaced, [])
  assert.equal(result.blocks[0].startTime, '09:00')
  assert.equal(result.blocks[1].startTime, '10:30')
  assert.equal(result.blocks[2].startTime, '11:00')
  assert.equal(result.blocks[3].startTime, '12:00')
  assert.equal(plan.blocks[1].startTime, '09:40')
})

test('reports tasks that do not fit without dropping them', () => {
  const result = replanRemaining(plan, '12:45', [2], [])
  assert.deepEqual(result.unplaced, [1, 3])
  assert.equal(result.blocks.length, 4)
})

test('keeps in-progress work and rejects invalid times', () => {
  const result = replanRemaining(plan, '10:00', [], [1])
  assert.equal(result.blocks[1].startTime, '09:40')
  assert.throws(() => replanRemaining(plan, '25:00', [], []))
  assert.throws(() => replanRemaining(plan, '13:00', [], []))
})

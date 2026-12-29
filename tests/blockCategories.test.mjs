import test from 'node:test'
import assert from 'node:assert/strict'
import { BLOCK_CATEGORIES, PLANNING_CATEGORIES } from '../src/lib/blockCategories.ts'

test('time slots accept every planning category and legacy categories', () => {
  for (const category of PLANNING_CATEGORIES) assert.ok(BLOCK_CATEGORIES.includes(category))
  for (const category of ['health', 'deep-work', 'communication', 'break']) {
    assert.ok(BLOCK_CATEGORIES.includes(category))
  }
  assert.equal(new Set(BLOCK_CATEGORIES).size, BLOCK_CATEGORIES.length)
})

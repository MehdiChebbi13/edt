import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formaterDuree } from '../src/lib/edt/dates.js'

test('writes a duration', () => {
  assert.equal(formaterDuree(10000), '1 min')
  assert.equal(formaterDuree(45 * 60000), '45 min')
  assert.equal(formaterDuree(60 * 60000), '1 h')
  assert.equal(formaterDuree(65 * 60000), '1 h 05')
})

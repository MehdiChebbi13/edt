import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ajouterEntetes } from '../src/lib/server/entetes.js'

test('adds the security headers and keeps the others', () => {
  const headers = new Headers({ location: '/login' })
  ajouterEntetes(headers)
  assert.deepEqual(Object.fromEntries(headers), {
    location: '/login',
    'referrer-policy': 'same-origin',
    'strict-transport-security': 'max-age=31536000',
    'x-content-type-options': 'nosniff'
  })
})

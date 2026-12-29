import { test } from 'node:test'
import assert from 'node:assert/strict'
import { creationAutorisee } from '../src/lib/auth/regles.js'

test('only a local, unsecured app without a password can be set up', () => {
  assert.equal(creationAutorisee({ motDePasseDefini: false, cookieSecurise: false }), true)
  assert.equal(creationAutorisee({ motDePasseDefini: false, cookieSecurise: true }), false)
  assert.equal(creationAutorisee({ motDePasseDefini: true, cookieSecurise: false }), false)
  assert.equal(creationAutorisee({ motDePasseDefini: true, cookieSecurise: true }), false)
})

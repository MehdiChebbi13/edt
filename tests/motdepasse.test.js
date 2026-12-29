import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { hacherMotDePasse, motDePasseCorrect } from '../src/lib/auth/motdepasse.js'
import { codeTotp } from '../src/lib/auth/totp.js'

test('accepts the right password only', () => {
  const hash = hacherMotDePasse('correct horse')
  assert.match(hash, /^[0-9a-f]{32}:[0-9a-f]{128}$/)
  assert.equal(motDePasseCorrect('correct horse', hash), true)
  assert.equal(motDePasseCorrect('wrong horse', hash), false)
})

test('refuses everything when the stored hash is missing or broken', () => {
  for (const hash of ['', 'abc', 'abc:', ':abc', 'sel:pashexa']) {
    assert.equal(motDePasseCorrect('', hash), false)
    assert.equal(motDePasseCorrect('x', hash), false)
  }
  assert.equal(motDePasseCorrect(undefined, hacherMotDePasse('x')), false)
})

test('the secrets script prints usable .env lines', () => {
  const { stdout, status } = spawnSync(process.execPath, ['scripts/secrets.js'], { input: 'un long mot de passe\n', encoding: 'utf8' })
  assert.equal(status, 0)
  const hash = stdout.match(/^MOT_DE_PASSE_HASH=(.+)$/m)[1]
  const secret = stdout.match(/^TOTP_SECRET=([A-Z2-7]{32})$/m)[1]
  assert.equal(motDePasseCorrect('un long mot de passe', hash), true)
  assert.match(codeTotp(secret, 0), /^\d{6}$/)
})

test('the secrets script refuses a short password', () => {
  const { stdout, status } = spawnSync(process.execPath, ['scripts/secrets.js'], { input: 'trop court\n', encoding: 'utf8' })
  assert.equal(status, 1)
  assert.doesNotMatch(stdout, /MOT_DE_PASSE_HASH/)
})

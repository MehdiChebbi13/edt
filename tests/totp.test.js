import { test } from 'node:test'
import assert from 'node:assert/strict'
import { codeTotp, verifierTotp } from '../src/lib/auth/totp.js'

const SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

test('matches the RFC 6238 values', () => {
  assert.equal(codeTotp(SECRET, 59_000), '287082')
  assert.equal(codeTotp(SECRET, 1_111_111_109_000), '081804')
  assert.equal(codeTotp(SECRET, 1_234_567_890_000), '005924')
})

test('reads a secret typed in lowercase groups', () => {
  assert.equal(codeTotp('gezd gnbv gy3t qojq gezd gnbv gy3t qojq', 59_000), '287082')
})

test('accepts one step of clock drift, not two', () => {
  const code = codeTotp(SECRET, 59_000)
  assert.equal(verifierTotp(SECRET, code, 59_000, 0), 1)
  assert.equal(verifierTotp(SECRET, code, 89_000, 0), 1)
  assert.equal(verifierTotp(SECRET, code, 119_000, 0), null)
})

test('refuses a reused code', () => {
  assert.equal(verifierTotp(SECRET, codeTotp(SECRET, 59_000), 59_000, 1), null)
})

test('refuses malformed codes and throws on a broken secret', () => {
  for (const code of ['', '12345', 'abcdef', null, 287082]) {
    assert.equal(verifierTotp(SECRET, code, 59_000, 0), null)
  }
  assert.throws(() => codeTotp('pas du base32 !', 59_000))
  assert.throws(() => codeTotp('GEZDGNBV', 59_000))
})

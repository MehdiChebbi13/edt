import { test } from 'node:test'
import assert from 'node:assert/strict'
import { creerLimiteur } from '../src/lib/auth/limiteur.js'

const creer = () => creerLimiteur({ parIp: 5, global: 50, fenetreMs: 900_000 })

test('blocks a visitor after 5 failures, then forgets', () => {
  const l = creer()
  for (let i = 0; i < 4; i++) l.noterEchec('2.2.2.2', 0)
  assert.equal(l.estBloque('2.2.2.2', 0), false)
  l.noterEchec('2.2.2.2', 0)
  assert.equal(l.estBloque('2.2.2.2', 0), true)
  assert.equal(l.estBloque('3.3.3.3', 0), false)
  assert.equal(l.estBloque('2.2.2.2', 900_001), false)
})

test('treats one IPv6 /64 network as one visitor', () => {
  const l = creer()
  for (let i = 1; i <= 5; i++) l.noterEchec(`2001:db8:1:2::${i}`, 0)
  assert.equal(l.estBloque('2001:db8:1:2:aaaa::9', 0), true)
  assert.equal(l.estBloque('2001:0DB8:0001:0002:0:0:0:7', 0), true)
  assert.equal(l.estBloque('2001:db8:1:3::1', 0), false)
})

test('reads an IPv4 address written as IPv6 as the same visitor', () => {
  const l = creer()
  for (let i = 0; i < 5; i++) l.noterEchec('::ffff:2.2.2.2', 0)
  assert.equal(l.estBloque('2.2.2.2', 0), true)
  assert.equal(l.estBloque('::ffff:3.3.3.3', 0), false)
})

test('blocks everyone after 50 failures', () => {
  const l = creer()
  for (let i = 0; i < 50; i++) l.noterEchec(`10.0.0.${i}`, 0)
  assert.equal(l.estBloque('9.9.9.9', 0), true)
  assert.equal(l.estBloque('9.9.9.9', 900_001), false)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { demanderPont } from '../src/lib/repas/pont.js'

const chemin = () => join(mkdtempSync(join(tmpdir(), 'pont-')), 'pont.sock')

async function avecServeur(reponse, essai) {
  const socket = chemin()
  const serveur = http.createServer(reponse)
  await new Promise(ok => serveur.listen(socket, ok))
  try {
    await essai(socket)
  } finally {
    serveur.closeAllConnections()
    serveur.close()
  }
}

test('sends the request and returns status, type and body', () =>
  avecServeur((req, res) => {
    let corps = ''
    req.on('data', d => (corps += d))
    req.on('end', () => {
      res.writeHead(201, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ methode: req.method, url: req.url, corps, taille: req.headers['content-length'] }))
    })
  }, async socket => {
    const r = await demanderPont(socket, '/days/today/meals', { methode: 'POST', corps: { name: 'pâtes' } })
    assert.equal(r.status, 201)
    assert.deepEqual(JSON.parse(r.corps), { methode: 'POST', url: '/days/today/meals', corps: '{"name":"pâtes"}', taille: '17' })
  }))

test('keeps binary bodies intact', () =>
  avecServeur((req, res) => res.writeHead(200, { 'content-type': 'image/jpeg' }).end(Buffer.from([0xff, 0xd8, 0, 1])), async socket => {
    const r = await demanderPont(socket, '/photos/x')
    assert.equal(r.type, 'image/jpeg')
    assert.deepEqual([...r.corps], [0xff, 0xd8, 0, 1])
  }))

test('rejects when the bridge is absent, cut or too slow', async () => {
  await assert.rejects(demanderPont(chemin(), '/health'))
  await avecServeur((req, res) => res.destroy(), socket => assert.rejects(demanderPont(socket, '/health')))
  await avecServeur(() => {}, socket => assert.rejects(demanderPont(socket, '/health', { delaiMs: 50 })))
})

import { createHash, randomBytes } from 'node:crypto'
import * as env from '$app/env/private'
import db from '#lib/server/db.js'
import { hacherMotDePasse, motDePasseCorrect } from './motdepasse.js'
import { decoderBase32, verifierTotp } from './totp.js'

db.exec('CREATE TABLE IF NOT EXISTS sessions (jeton_hash TEXT PRIMARY KEY, expire_le INTEGER NOT NULL)')
db.exec('CREATE INDEX IF NOT EXISTS sessions_expire_le ON sessions (expire_le)')
db.exec('CREATE TABLE IF NOT EXISTS mot_de_passe (id INTEGER PRIMARY KEY CHECK (id = 1), hash TEXT NOT NULL)')

export const DUREE_SESSION_S = 30 * 86400
const ECHECS_MAX = 5
const FENETRE_ECHECS = 15 * 60000
const echecs = new Map()

const hacher = jeton => createHash('sha256').update(jeton).digest('hex')

export const LONGUEUR_MIN = 8

function hashAttendu() {
  return env.MOT_DE_PASSE_HASH || db.prepare('SELECT hash FROM mot_de_passe WHERE id = 1').get()?.hash || ''
}

export function motDePasseDefini() {
  return Boolean(hashAttendu())
}

export function definirMotDePasse(motDePasse) {
  db.prepare('INSERT INTO mot_de_passe (id, hash) VALUES (1, ?)').run(hacherMotDePasse(motDePasse))
}

export function verifierMotDePasse(motDePasse) {
  return motDePasseCorrect(motDePasse, hashAttendu())
}

export const codeRequis = Boolean(env.TOTP_SECRET)
if (codeRequis) decoderBase32(env.TOTP_SECRET)
let dernierPas = 0

export function verifierCode(code) {
  if (!codeRequis) return true
  const pas = verifierTotp(env.TOTP_SECRET, code, Date.now(), dernierPas)
  if (pas === null) return false
  dernierPas = pas
  return true
}

export function estBloque(ip) {
  const recents = (echecs.get(ip) ?? []).filter(t => t > Date.now() - FENETRE_ECHECS)
  echecs.set(ip, recents)
  return recents.length >= ECHECS_MAX
}

export function noterEchec(ip) {
  echecs.set(ip, [...(echecs.get(ip) ?? []), Date.now()])
}

export function creerSession() {
  const jeton = randomBytes(32).toString('base64url')
  db.prepare('DELETE FROM sessions WHERE expire_le < ?').run(Date.now())
  db.prepare('INSERT INTO sessions (jeton_hash, expire_le) VALUES (?, ?)').run(hacher(jeton), Date.now() + DUREE_SESSION_S * 1000)
  return jeton
}

export function sessionValide(jeton) {
  return Boolean(jeton && db.prepare('SELECT 1 FROM sessions WHERE jeton_hash = ? AND expire_le > ?').get(hacher(jeton), Date.now()))
}

export function supprimerSession(jeton) {
  if (jeton) db.prepare('DELETE FROM sessions WHERE jeton_hash = ?').run(hacher(jeton))
}

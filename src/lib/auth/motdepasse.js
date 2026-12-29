import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const HASH = /^([^:]+):([0-9a-f]{128})$/i

export function hacherMotDePasse(motDePasse) {
  const sel = randomBytes(16).toString('hex')
  return `${sel}:${scryptSync(motDePasse, sel, 64).toString('hex')}`
}

export function motDePasseCorrect(motDePasse, stocke) {
  const [, sel, hash] = stocke.match(HASH) ?? []
  if (!hash || typeof motDePasse !== 'string') return false
  return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(motDePasse, sel, 64))
}

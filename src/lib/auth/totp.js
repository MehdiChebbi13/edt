import { createHmac, timingSafeEqual } from 'node:crypto'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const PAS_MS = 30000
const OCTETS_MIN = 10

export function encoderBase32(octets) {
  let bits = ''
  for (const octet of octets) bits += octet.toString(2).padStart(8, '0')
  return bits.match(/.{1,5}/g).map(b => ALPHABET[parseInt(b.padEnd(5, '0'), 2)]).join('')
}

export function decoderBase32(texte) {
  let bits = ''
  for (const lettre of texte.replace(/[\s=]/g, '').toUpperCase()) {
    const valeur = ALPHABET.indexOf(lettre)
    if (valeur < 0) throw new Error('TOTP_SECRET invalide : base32 attendu')
    bits += valeur.toString(2).padStart(5, '0')
  }
  const octets = Buffer.from((bits.match(/.{8}/g) ?? []).map(b => parseInt(b, 2)))
  if (octets.length < OCTETS_MIN) throw new Error('TOTP_SECRET trop court')
  return octets
}

function codeDuPas(cle, pas) {
  const compteur = Buffer.alloc(8)
  compteur.writeBigUInt64BE(BigInt(pas))
  const empreinte = createHmac('sha1', cle).update(compteur).digest()
  const position = empreinte.at(-1) & 15
  return String((empreinte.readUInt32BE(position) & 0x7fffffff) % 1e6).padStart(6, '0')
}

export function codeTotp(secret, instant) {
  return codeDuPas(decoderBase32(secret), Math.floor(instant / PAS_MS))
}

export function verifierTotp(secret, code, instant, dernierPas) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return null
  const cle = decoderBase32(secret)
  const actuel = Math.floor(instant / PAS_MS)
  for (const pas of [actuel - 1, actuel, actuel + 1]) {
    if (pas > dernierPas && timingSafeEqual(Buffer.from(codeDuPas(cle, pas)), Buffer.from(code))) return pas
  }
  return null
}

export const MACROS = [
  { cle: 'protein_g', libelle: 'Protéines' },
  { cle: 'carbs_g', libelle: 'Glucides' },
  { cle: 'fat_g', libelle: 'Lipides' }
]

const NOMBRES = ['kcal', ...MACROS.map(m => m.cle)]
const midi = jour => new Date(`${jour}T12:00`)

export function decalerJour(jour, nombre) {
  const d = midi(jour)
  d.setDate(d.getDate() + nombre)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function libelleJour(jour, aujourdhui) {
  if (jour === aujourdhui) return "Aujourd'hui"
  if (jour === decalerJour(aujourdhui, -1)) return 'Hier'
  return midi(jour).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

export const initiale = jour => midi(jour).toLocaleDateString('fr-FR', { weekday: 'narrow' })

export const finTendance = (jour, aujourdhui) => (jour >= decalerJour(aujourdhui, -6) ? aujourdhui : jour)

export const part = (valeur, cible) => (cible ? Math.min(1, valeur / cible) : null)

export function hauteur(kcal, jours, cible) {
  if (kcal === null) return null
  const maximum = Math.max(cible ?? 0, ...jours.map(j => j.kcal ?? 0))
  return maximum ? kcal / maximum : 0
}

export function lireSaisie(saisie) {
  const name = saisie.name.trim()
  if (!name) throw new Error('Donne un nom au repas')
  for (const cle of NOMBRES)
    if (!Number.isInteger(saisie[cle]) || saisie[cle] < 0) throw new Error('Les calories et les macros sont des nombres entiers')
  return { name, time: saisie.time || null, ...Object.fromEntries(NOMBRES.map(cle => [cle, saisie[cle]])) }
}

export const differences = (repas, saisie) =>
  Object.fromEntries(['name', 'time', ...NOMBRES].filter(cle => saisie[cle] !== repas[cle]).map(cle => [cle, saisie[cle]]))

export const reference = ({ name, time, kcal }) => ({ name, time, kcal })

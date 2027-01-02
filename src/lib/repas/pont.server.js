import { json } from '@sveltejs/kit'
import { CHEMIN_PONT } from '$app/env/private'
import { demanderPont } from './pont.js'

const PRIVE = { 'cache-control': 'private, no-store' }

const refus = (status, message) => new Response(message, { status, headers: PRIVE })

function traduire(raison) {
  if (raison.includes('in the future')) return raison.includes('day') ? 'Ce jour est dans le futur' : 'Cette heure est dans le futur'
  return 'Saisie refusée. Vérifie les valeurs et réessaie.'
}

// Sends a request to the bridge. Returns { donnees } or { refus } with the answer for the phone.
export async function pont(chemin, options = {}) {
  if (!CHEMIN_PONT) return { refus: refus(503, "Le journal des repas n'est pas relié à ce serveur") }
  let reponse
  try {
    reponse = await demanderPont(CHEMIN_PONT, chemin, options)
  } catch {
    return { refus: refus(503, options.methode ? 'Le journal des repas ne répond pas. Vérifie la journée avant de réessayer.' : 'Le journal des repas ne répond pas') }
  }
  if (reponse.status < 300) return { donnees: reponse.type === 'application/json' ? JSON.parse(reponse.corps) : reponse.corps, type: reponse.type }
  if (reponse.status === 409) return { refus: refus(409, 'Ce repas a changé entre-temps. La journée a été rechargée.') }
  if (reponse.status === 504) return { refus: refus(504, 'Réponse trop longue. Vérifie la journée avant de réessayer.') }
  if (reponse.status < 500) return { refus: refus(reponse.status, traduire(JSON.parse(reponse.corps).error)) }
  return { refus: refus(reponse.status, 'Le journal des repas a un problème avec cette journée') }
}

export async function relayer(chemin, options) {
  const { donnees, refus } = await pont(chemin, options)
  return refus ?? json(donnees, { headers: PRIVE })
}

export const lireDate = date => (date == null ? 'today' : /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null)

export const dateInvalide = () => refus(400, 'Date invalide')

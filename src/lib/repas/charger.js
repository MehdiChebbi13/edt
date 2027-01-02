import { redirect } from '@sveltejs/kit'

// A missing meal log must not take the rest of the page with it: the error is returned, not thrown.
export async function chargerRepas(fetch, date) {
  let reponse
  try {
    reponse = await fetch(`/api/repas${date ? `?date=${encodeURIComponent(date)}` : ''}`)
  } catch {
    return { erreur: 'Pas de connexion au serveur' }
  }
  if (reponse.status === 401) redirect(307, '/login')
  return reponse.ok ? reponse.json() : { erreur: await reponse.text() }
}

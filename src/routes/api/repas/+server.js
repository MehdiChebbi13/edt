import { json } from '@sveltejs/kit'
import { lireCorps } from '#lib/server/corps.js'
import { finTendance } from '#lib/repas/calculs.js'
import { dateInvalide, lireDate, pont, relayer } from '#lib/repas/pont.server.js'

export async function GET({ url }) {
  const date = lireDate(url.searchParams.get('date'))
  if (!date) return dateInvalide()
  const jour = await pont(`/days/${date}`)
  if (jour.refus) return jour.refus
  const tendance = await pont(`/trend?days=7&to=${finTendance(jour.donnees.date, jour.donnees.today)}`)
  if (tendance.refus) return tendance.refus
  return json({ jour: jour.donnees, tendance: tendance.donnees }, { headers: { 'cache-control': 'private, no-store' } })
}

export async function POST({ request }) {
  const { date: recue, ...corps } = await lireCorps(request)
  const date = lireDate(recue)
  if (!date) return dateInvalide()
  return relayer(`/days/${date}/meals`, { methode: 'POST', corps })
}

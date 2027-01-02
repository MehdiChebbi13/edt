import { lireCorps } from '#lib/server/corps.js'
import { dateInvalide, lireDate, relayer } from '#lib/repas/pont.server.js'

const modifier = methode => async ({ request, params }) => {
  const { date: recue, ...corps } = await lireCorps(request)
  const date = recue && lireDate(recue)
  if (!date) return dateInvalide()
  return relayer(`/days/${date}/meals/${encodeURIComponent(params.n)}`, { methode, corps })
}

export const PATCH = modifier('PATCH')
export const DELETE = modifier('DELETE')

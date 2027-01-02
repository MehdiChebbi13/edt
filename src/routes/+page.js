import { charger } from '#lib/charger.js'
import { chargerRepas } from '#lib/repas/charger.js'

export async function load({ fetch, depends }) {
  depends('app:edt')
  depends('app:repas')
  const [edt, partiels, repas] = await Promise.all([charger(fetch, '/api/edt'), charger(fetch, '/api/partiels'), chargerRepas(fetch)])
  return { cours: edt.cours, partiels, repas }
}

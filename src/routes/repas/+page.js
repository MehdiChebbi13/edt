import { chargerRepas } from '#lib/repas/charger.js'

export async function load({ fetch, depends, url }) {
  depends('app:repas')
  return { repas: await chargerRepas(fetch, url.searchParams.get('date')) }
}

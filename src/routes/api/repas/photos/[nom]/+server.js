import { pont } from '#lib/repas/pont.server.js'

export async function GET({ params }) {
  const { donnees, type, refus } = await pont(`/photos/${encodeURIComponent(params.nom)}`)
  // no-store: only the service worker keeps photos, so that logging out removes them.
  return refus ?? new Response(donnees, { headers: { 'content-type': type, 'cache-control': 'private, no-store' } })
}

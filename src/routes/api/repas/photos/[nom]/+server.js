import { pont } from '#lib/repas/pont.server.js'

export async function GET({ params }) {
  const { donnees, type, refus } = await pont(`/photos/${encodeURIComponent(params.nom)}`)
  return refus ?? new Response(donnees, { headers: { 'content-type': type, 'cache-control': 'private, max-age=31536000, immutable' } })
}

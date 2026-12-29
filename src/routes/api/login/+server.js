import { json } from '@sveltejs/kit'
import * as env from '$app/env/private'
import { DUREE_SESSION_S, LONGUEUR_MIN, codeRequis, creerSession, definirMotDePasse, estBloque, motDePasseDefini, noterEchec, verifierCode, verifierMotDePasse } from '#lib/auth/auth.server.js'
import { creationAutorisee } from '#lib/auth/regles.js'
import { lireCorps } from '#lib/server/corps.js'

const cookieSecurise = env.COOKIE_SECURE !== 'false'
const aDefinir = () => creationAutorisee({ motDePasseDefini: motDePasseDefini(), cookieSecurise })

export function GET() {
  return json({ aDefinir: aDefinir(), longueurMin: LONGUEUR_MIN, codeRequis })
}

export async function POST({ request, cookies, getClientAddress }) {
  const ip = getClientAddress()
  const { motDePasse, code } = await lireCorps(request)
  if (estBloque(ip)) return new Response('Trop de tentatives, réessaie dans 15 minutes', { status: 429 })
  if (aDefinir()) {
    if (typeof motDePasse !== 'string' || motDePasse.length < LONGUEUR_MIN) return new Response(`Au moins ${LONGUEUR_MIN} caractères`, { status: 400 })
    definirMotDePasse(motDePasse)
  } else if (!motDePasseDefini()) {
    return new Response('Application non configurée : renseigne MOT_DE_PASSE_HASH, ou COOKIE_SECURE=false en local', { status: 503 })
  } else if (!verifierMotDePasse(motDePasse) || !verifierCode(code)) {
    noterEchec(ip)
    return new Response(codeRequis ? 'Mot de passe ou code incorrect' : 'Mot de passe incorrect', { status: 401 })
  }
  cookies.set('session', creerSession(), {
    path: '/',
    httpOnly: true,
    secure: cookieSecurise,
    sameSite: 'lax',
    maxAge: DUREE_SESSION_S
  })
  return new Response(null, { status: 204 })
}

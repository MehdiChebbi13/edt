import { invalidate } from '$app/navigation'
import { api } from '#lib/api.js'
import { annoncer } from '#lib/ui/annonce.svelte.js'
import { reference } from './calculs.js'

const PAS_SYNCHRONISE = ' · copie GitHub en attente'

async function fini(texte, synced, action) {
  annoncer(`${texte}${synced ? '' : PAS_SYNCHRONISE}`, action)
  await invalidate('app:repas')
}

const retirer = (date, repas) => api(`/api/repas/${repas.n}`, { methode: 'DELETE', corps: { date, expected: reference(repas) } })

async function annulerAjout(date, repas) {
  annoncer('Annulation…')
  try {
    const { synced } = await retirer(date, repas)
    await fini('Ajout annulé', synced)
  } catch (e) {
    annoncer(e.message)
    await invalidate('app:repas')
  }
}

export async function ajouterRepas(date, corps) {
  const { day, n, synced } = await api('/api/repas', { methode: 'POST', corps: { ...(date && { date }), ...corps } })
  const repas = day.meals.find(m => m.n === n)
  await fini(`Ajouté : ${repas?.name ?? 'repas'}`, synced, repas && { libelle: 'Annuler', faire: () => annulerAjout(day.date, repas) })
}

export async function corrigerRepas(date, repas, changements) {
  const { synced } = await api(`/api/repas/${repas.n}`, { methode: 'PATCH', corps: { date, ...changements, expected: reference(repas) } })
  await fini('Repas corrigé', synced)
}

export async function supprimerRepas(date, repas) {
  const { synced } = await retirer(date, repas)
  await fini('Repas retiré', synced)
}

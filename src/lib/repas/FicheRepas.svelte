<script>
  import { onDestroy } from 'svelte'
  import { invalidate } from '$app/navigation'
  import { fade, fly } from 'svelte/transition'
  import Icone from '#lib/ui/Icone.svelte'
  import { annoncer } from '#lib/ui/annonce.svelte.js'
  import { glisser } from '#lib/ui/glisser.js'
  import { corrigerRepas, supprimerRepas } from './actions.js'
  import { differences } from './calculs.js'
  import SaisieRepas from './SaisieRepas.svelte'

  let { repas, jour, onclose } = $props()

  let erreur = $state('')
  let occupe = $state(false)
  let envoi = $state(false)
  let parti = false
  let bloque = $derived(occupe || envoi)

  onDestroy(() => (parti = true))

  function fermer() {
    if (bloque) return false
    onclose()
  }

  async function executer(action) {
    try {
      await action()
    } catch (e) {
      // 409: the version shown is out of date, the day must be seen again before insisting.
      if (e.status !== 409 && !parti) throw e
      annoncer(e.message)
      await invalidate('app:repas')
    }
    if (!parti) onclose()
  }

  function corriger(saisie) {
    const changements = differences(repas, saisie)
    return executer(async () => Object.keys(changements).length && corrigerRepas(jour, repas, changements))
  }

  async function supprimer() {
    if (bloque || !confirm(`Retirer « ${repas.name} » ?`)) return
    occupe = true
    try {
      await executer(() => supprimerRepas(jour, repas))
    } catch (e) {
      erreur = e.message
    }
    occupe = false
  }
</script>

<div class="fond-modal" onclick={fermer} role="presentation" transition:fade={{ duration: 150 }}></div>
<div class="feuille" use:glisser={fermer} role="dialog" aria-modal="true" aria-label={repas.name} transition:fly={{ y: 300, duration: 220 }}>
  <button type="button" class="poignee"></button>
  <header>
    <h2>{repas.name}</h2>
    <button type="button" class="bouton-icone" onclick={fermer} disabled={bloque} aria-label="Fermer"><Icone nom="fermer" /></button>
  </header>
  {#if repas.photo}<img src="/api/repas/photos/{repas.photo}" alt="Photo du repas" />{/if}
  <SaisieRepas valeurs={repas} libelle="Enregistrer" onenvoyer={corriger} bind:occupe={envoi} />
  {#if erreur}<p class="message-erreur" role="alert"><Icone nom="attention" taille={18} />{erreur}</p>{/if}
  <button class="bouton-danger" onclick={supprimer} disabled={bloque}><Icone nom="poubelle" taille={18} />{occupe ? 'Suppression…' : 'Retirer ce repas'}</button>
</div>

<style>
  header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 14px; }
  h2 { font-size: 20px; font-weight: 800; overflow-wrap: anywhere; }
  h2::first-letter { text-transform: uppercase; }
  img { display: block; width: 100%; max-height: 42dvh; margin-bottom: 16px; border-radius: var(--rayon); background: var(--surface-2); object-fit: contain; }
  .message-erreur { margin: 12px 0 0; }
  .bouton-danger { width: 100%; min-height: 48px; margin-top: 10px; }
</style>

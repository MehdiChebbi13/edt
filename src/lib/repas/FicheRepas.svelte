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
  let entiere = $state(false)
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
  {#if repas.photo}
    <button type="button" class="photo" class:entiere onclick={() => (entiere = !entiere)} aria-label={entiere ? 'Réduire la photo' : 'Voir la photo entière'}>
      <img src="/api/repas/photos/{repas.photo}" alt="Photo du repas" />
    </button>
  {/if}
  <SaisieRepas valeurs={repas} libelle="Enregistrer" onenvoyer={corriger} bind:occupe={envoi}>
    {#snippet secondaire()}
      <button type="button" class="supprimer" onclick={supprimer} disabled={bloque} aria-label="Retirer ce repas"><Icone nom="poubelle" taille={23} epaisseur={1.9} /></button>
    {/snippet}
  </SaisieRepas>
  {#if erreur}<p class="message-erreur" role="alert"><Icone nom="attention" taille={18} />{erreur}</p>{/if}
</div>

<style>
  header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
  h2 { font-size: 26px; font-weight: 700; letter-spacing: -0.015em; overflow-wrap: anywhere; }
  h2::first-letter { text-transform: uppercase; }
  header .bouton-icone { width: 44px; height: 44px; margin-right: -10px; color: var(--texte); }
  .photo { display: block; width: 100%; min-height: 0; margin-bottom: 20px; padding: 0; overflow: hidden; border-radius: var(--rayon-l); background: var(--surface-3); }
  img { display: block; width: 100%; height: 264px; object-fit: cover; }
  .entiere img { height: auto; }
  .message-erreur { margin: 12px 0 0; }
  .supprimer { width: 56px; height: 56px; padding: 0; border-radius: 18px; background: var(--surface-3); }
</style>

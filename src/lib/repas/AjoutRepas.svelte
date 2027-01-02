<script>
  import { onDestroy, onMount } from 'svelte'
  import { fade, fly } from 'svelte/transition'
  import { api } from '#lib/api.js'
  import Icone from '#lib/ui/Icone.svelte'
  import { annoncer } from '#lib/ui/annonce.svelte.js'
  import { glisser } from '#lib/ui/glisser.js'
  import { ajouterRepas } from './actions.js'
  import { MACROS, libelleJour } from './calculs.js'
  import SaisieRepas from './SaisieRepas.svelte'

  let { jour, aujourdhui, onclose } = $props() // jour is null for today

  let habituels = $state(null)
  let erreur = $state('')
  let enCours = $state(null)
  let saisie = $state(null)
  let envoi = $state(false)
  let parti = false
  let bloque = $derived(!!enCours || envoi)

  onDestroy(() => (parti = true))

  // Closing during a save would hide its result.
  function fermer() {
    if (bloque) return false
    onclose()
  }

  // Changing page also closes the sheet: a failure is then shown outside it.
  async function ajouter(corps) {
    try {
      await ajouterRepas(jour, corps)
    } catch (e) {
      if (!parti) throw e
      annoncer(e.message)
    }
    if (!parti) onclose()
  }

  const incomplet = h => h.kcal === null || MACROS.some(m => h[m.cle] === null)
  const maintenant = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  onMount(async () => {
    try {
      habituels = await api('/api/repas/habituels')
    } catch (e) {
      erreur = e.message
      habituels = []
    }
  })

  const saisir = name => (saisie = { name, time: jour ? '' : maintenant() })

  async function choisir(h) {
    if (enCours) return
    if (incomplet(h)) return saisir(h.name)
    enCours = h.name
    erreur = ''
    try {
      await ajouter({ pattern: h.name, ...(!jour && { time: 'now' }) })
    } catch (e) {
      erreur = e.message
    }
    enCours = null
  }

  const envoyer = ({ time, ...repas }) => ajouter({ ...repas, ...(time && { time }) })
</script>

<div class="fond-modal" onclick={fermer} role="presentation" transition:fade={{ duration: 150 }}></div>
<div class="feuille" use:glisser={fermer} role="dialog" aria-modal="true" aria-label="Ajouter un repas" transition:fly={{ y: 300, duration: 220 }}>
  <button type="button" class="poignee"></button>
  <header>
    <div>
      <h2>Ajouter un repas</h2>
      {#if jour}<p class="jour">{libelleJour(jour, aujourdhui)}, sans heure</p>{/if}
    </div>
    <button type="button" class="bouton-icone" onclick={fermer} disabled={bloque} aria-label="Fermer"><Icone nom="fermer" /></button>
  </header>

  {#if erreur}<p class="message-erreur" role="alert"><Icone nom="attention" taille={18} />{erreur}</p>{/if}

  {#if saisie}
    <SaisieRepas valeurs={saisie} libelle="Ajouter" onenvoyer={envoyer} bind:occupe={envoi} />
  {:else}
    <button class="rangee ecrire" disabled={!!enCours} onclick={() => saisir('')}><Icone nom="crayon" />Saisir un autre repas</button>
    {#if habituels === null}
      <p class="vide">Chargement…</p>
    {:else if habituels.length}
      <h3 class="section-titre">Repas habituels</h3>
      <ul>
        {#each habituels as h (h.name)}
          <li>
            <button class="rangee" disabled={!!enCours} onclick={() => choisir(h)}>
              <span class="texte">
                <strong>{h.name}</strong>
                <span class="chiffre">{#if enCours === h.name}Enregistrement…{:else if incomplet(h)}Calories à saisir{:else}{h.kcal} kcal · P {h.protein_g} · G {h.carbs_g} · L {h.fat_g}{/if}</span>
              </span>
              <Icone nom={incomplet(h) ? 'crayon' : 'plus'} taille={20} />
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>

<style>
  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  h2 { font-size: 22px; font-weight: 800; }
  .jour { margin: 2px 0 0; font-size: 14px; color: var(--accent); }
  .jour::first-letter { text-transform: uppercase; }
  ul { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .rangee { justify-content: flex-start; gap: 12px; width: 100%; min-height: 58px; padding: 8px 16px; border-radius: var(--rayon); text-align: left; }
  .rangee :global(svg) { color: var(--accent); }
  .ecrire { min-height: 52px; background: transparent; box-shadow: inset 0 0 0 1px var(--bordure-forte); }
  .texte { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .texte strong { overflow-wrap: anywhere; }
  .texte strong::first-letter { text-transform: uppercase; }
  .texte span { font-size: 13px; font-weight: 400; color: var(--texte-2); }
</style>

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
    <button class="bouton-principal ecrire" disabled={!!enCours} onclick={() => saisir('')}><Icone nom="crayon" taille={21} />Saisir un autre repas</button>
    {#if habituels === null}
      <p class="vide">Chargement…</p>
    {:else if habituels.length}
      <h3 class="section-titre">Repas habituels</h3>
      <ul class="carte">
        {#each habituels as h (h.name)}
          <li>
            <button class="rangee" disabled={!!enCours} onclick={() => choisir(h)}>
              <span class="texte">
                <strong>{h.name}</strong>
                <span class="detail chiffre">{#if enCours === h.name}Enregistrement…{:else if incomplet(h)}Calories à saisir{:else}<b>{h.kcal} kcal</b><span>P {h.protein_g}</span><span>G {h.carbs_g}</span><span>L {h.fat_g}</span>{/if}</span>
              </span>
              <span class="plus"><Icone nom={incomplet(h) ? 'crayon' : 'plus'} taille={22} epaisseur={incomplet(h) ? 2 : 2.4} /></span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>

<style>
  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  h2 { font-size: 26px; font-weight: 700; letter-spacing: -0.015em; }
  header .bouton-icone { width: 44px; height: 44px; margin-right: -10px; color: var(--texte); }
  .jour { margin: 2px 0 0; font-size: 15px; color: var(--accent); }
  .jour::first-letter { text-transform: uppercase; }
  .ecrire { width: 100%; min-height: 56px; gap: 10px; border-radius: 18px; font-size: 17px; }
  ul { margin: 0; padding: 2px 10px 2px 18px; list-style: none; }
  li + li { border-top: 1px solid var(--surface-2); }
  .rangee { justify-content: flex-start; gap: 12px; width: 100%; min-height: 71px; padding: 8px 0; border-radius: 0; background: none; text-align: left; }
  .rangee:disabled { opacity: 0.6; }
  .texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .texte strong { font-size: 16px; font-weight: 600; line-height: 20px; overflow-wrap: anywhere; }
  .texte strong::first-letter { text-transform: uppercase; }
  .detail { display: flex; flex-wrap: wrap; gap: 0 11px; white-space: nowrap; font-size: 14px; font-weight: 400; line-height: 18px; color: var(--texte-3); }
  .detail b { font-weight: 600; color: var(--texte); }
  .plus { display: grid; place-items: center; flex: 0 0 44px; height: 44px; border-radius: 15px; background: var(--accent-doux); color: var(--accent); }
</style>

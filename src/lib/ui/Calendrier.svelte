<script>
  import { ajouterMois, cleJour, debutVue, ajouterJours, estAujourdhui, formaterDate, premierDuMois } from '#lib/edt/dates.js'
  import Icone from './Icone.svelte'

  let { valeur = $bindable('') } = $props() // YYYY-MM-DD, empty when nothing is chosen

  let mois = $state(premierDuMois(new Date()))
  let titre = $derived(mois.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))
  let jours = $derived.by(() => {
    const premier = debutVue(mois, 7)
    const liste = Array.from({ length: 42 }, (_, i) => ajouterJours(premier, i))
    return liste.filter((d, i) => d.getMonth() === mois.getMonth() || (i < 7 && d < mois)).map(date => ({
      date,
      cle: cleJour(date),
      vide: date.getMonth() !== mois.getMonth()
    }))
  })
  let premierMois = $derived(mois <= premierDuMois(new Date()))
</script>

<div class="calendrier">
  <div class="tete">
    <button type="button" onclick={() => (mois = ajouterMois(mois, -1))} disabled={premierMois} aria-label="Mois précédent"><Icone nom="gauche" epaisseur={2.2} /></button>
    <strong aria-live="polite">{titre}</strong>
    <button type="button" onclick={() => (mois = ajouterMois(mois, 1))} aria-label="Mois suivant"><Icone nom="droite" epaisseur={2.2} /></button>
  </div>
  <div class="grille noms" aria-hidden="true">{#each 'LMMJVSD' as nom}<span>{nom}</span>{/each}</div>
  <div class="grille chiffre">
    {#each jours as { date, cle, vide } (cle)}
      {#if vide}
        <span></span>
      {:else}
        <button type="button" class:aujourdhui={estAujourdhui(date)} class:choisi={cle === valeur} disabled={cle < cleJour(new Date())} onclick={() => (valeur = cle === valeur ? '' : cle)} aria-pressed={cle === valeur} aria-label={formaterDate(date)}>{date.getDate()}</button>
      {/if}
    {/each}
  </div>
</div>

<style>
  .tete { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .tete strong { font-size: 16px; }
  .tete strong::first-letter { text-transform: uppercase; }
  .tete button { width: 44px; min-height: 44px; padding: 0; background: none; }
  .tete button:disabled { opacity: 1; color: var(--eteint); }
  .grille { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .noms { margin-bottom: 8px; font-size: 13px; line-height: 16px; text-align: center; color: var(--texte-3); }
  .grille button { min-width: 0; min-height: 44px; padding: 0; border-radius: 13px; background: none; font-size: 16px; font-weight: 500; }
  .grille button:disabled { opacity: 1; color: var(--eteint); }
  .grille .aujourdhui { background: var(--accent-doux); color: var(--accent); font-weight: 700; }
  .grille .choisi { background: var(--accent-plein); color: #fff; font-weight: 700; }
</style>

<script>
  import { onMount } from 'svelte'
  import { cleJour, formaterDate, formaterDuree, formaterHeure } from './dates.js'
  import { salleCourte } from './salle.js'

  let { cours } = $props()

  let maintenant = $state(Date.now())

  onMount(() => {
    const minuteur = setInterval(() => (maintenant = Date.now()), 30000)
    return () => clearInterval(minuteur)
  })

  let aVenir = $derived(cours.filter(c => !c.estEntreprise && !c.evenement?.journee && c.fin > maintenant).toSorted((a, b) => a.debut - b.debut))
  let premier = $derived(aVenir[0])
  let suivant = $derived(aVenir[1] && cleJour(aVenir[1].debut) === cleJour(premier.debut) ? aVenir[1] : null)
  let enCours = $derived(premier?.debut <= maintenant)
  let aujourdhui = $derived(premier && cleJour(premier.debut) === cleJour(maintenant))
</script>

{#if premier}
  <a href="/agenda">
    <div class="premier">
      <div class="quand chiffre">
        {#if enCours}
          <span>En cours</span><span>Encore {formaterDuree(premier.fin - maintenant)}, fin à {formaterHeure(premier.fin)}</span>
        {:else if aujourdhui}
          <span>Ensuite</span><span>Dans {formaterDuree(premier.debut - maintenant)}, à {formaterHeure(premier.debut)}</span>
        {:else}
          <span>Prochain cours</span><span class="date">{formaterDate(premier.debut)}, {formaterHeure(premier.debut)}</span>
        {/if}
      </div>
      <div class="bas">
        <h2>{premier.matiereAffichee}</h2>
        {#if premier.salle}<span class="salle">{salleCourte(premier.salle)}</span>{/if}
      </div>
    </div>
    {#if suivant}
      <div class="suivant">
        <b class="chiffre">{formaterHeure(suivant.debut)}</b>
        <span class="nom">{suivant.matiereAffichee}</span>
        {#if suivant.salle}<span class="lieu">{salleCourte(suivant.salle)}</span>{/if}
      </div>
    {/if}
  </a>
{/if}

<style>
  a { display: block; overflow: hidden; border-radius: var(--rayon-l); background: var(--surface-3); color: inherit; text-decoration: none; }
  .premier { display: flex; flex-direction: column; gap: 14px; padding: 16px 18px 18px; border-radius: var(--rayon-l); background: var(--orange); }
  .quand { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 12px; font-size: 14px; font-weight: 600; line-height: 20px; }
  .date::first-letter { text-transform: uppercase; }
  .bas { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
  h2 { min-width: 0; font-size: 25px; font-weight: 700; line-height: 28px; letter-spacing: -0.015em; overflow-wrap: anywhere; }
  .salle { flex-shrink: 0; max-width: 50%; padding: 6px 11px; border-radius: 10px; background: var(--texte); color: var(--surface); font-size: 16px; font-weight: 700; line-height: 20px; }
  .suivant { display: flex; align-items: baseline; gap: 12px; padding: 12px 18px 14px; }
  .suivant b { font-size: 15px; }
  .nom { flex: 1; min-width: 0; overflow: hidden; font-size: 16px; font-weight: 500; white-space: nowrap; text-overflow: ellipsis; }
  .lieu { flex-shrink: 0; max-width: 40%; padding-right: 11px; font-size: 15px; font-weight: 600; }
</style>

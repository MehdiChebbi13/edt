<script>
  import { onMount } from 'svelte'
  import { cleJour, formaterDuree, formaterHeure } from './dates.js'
  import { salleCourte } from './salle.js'

  let { cours, onselect } = $props()

  let maintenant = $state(Date.now())

  onMount(() => {
    const minuteur = setInterval(() => (maintenant = Date.now()), 30000)
    return () => clearInterval(minuteur)
  })

  let duJour = $derived(cours.filter(c => !c.estEntreprise && cleJour(c.debut) === cleJour(maintenant)).toSorted((a, b) => a.debut - b.debut))
  let enCours = $derived(duJour.find(c => c.debut <= maintenant && c.fin > maintenant))
  let ensuite = $derived(duJour.find(c => c.debut > maintenant))
</script>

{#snippet ligne(c, actuel)}
  <button class="ligne" class:actuel style="--couleur:{c.couleur}" onclick={() => onselect(c)}>
    <span class="barre"></span>
    <span class="texte">
      <span class="quand">
        {#if actuel}
          <span class="direct"></span>En cours, fin {formaterHeure(c.fin)} <span class="reste">dans {formaterDuree(c.fin - maintenant)}</span>
        {:else}
          Ensuite, {formaterHeure(c.debut)} <span class="reste">dans {formaterDuree(c.debut - maintenant)}</span>
        {/if}
      </span>
      <strong>{c.matiereAffichee}</strong>
    </span>
    {#if c.salle}<span class="salle">{salleCourte(c.salle)}</span>{/if}
  </button>
{/snippet}

{#if enCours || ensuite}
  <div class="bandeau">
    {#if enCours}{@render ligne(enCours, true)}{/if}
    {#if ensuite}{@render ligne(ensuite, false)}{/if}
  </div>
{/if}

<style>
  .bandeau {
    display: flex;
    flex-direction: column;
    margin: 6px 0 2px;
    overflow: hidden;
    border-radius: var(--rayon);
    background: var(--surface-3);
  }
  .ligne {
    display: flex;
    gap: 10px;
    align-items: center;
    justify-content: flex-start;
    min-height: 48px;
    padding: 5px 10px 5px 10px;
    border-radius: 0;
    background: transparent;
    font-weight: 400;
    text-align: left;
  }
  .ligne + .ligne { border-top: 1px solid #d6c7ac; }
  .barre { align-self: stretch; width: 4px; border-radius: 2px; background: var(--couleur); }
  .texte { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .quand {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--texte-3);
  }
  .actuel .quand { color: var(--accent); }
  .reste { font-weight: 500; color: var(--texte-2); }
  .direct { width: 7px; height: 7px; border-radius: 50%; background: var(--maintenant); box-shadow: 0 0 0 3px #d9775740; }
  strong { overflow: hidden; font-size: 15px; font-weight: 650; line-height: 1.3; white-space: nowrap; text-overflow: ellipsis; }
  .ligne:not(.actuel) strong { font-size: 14px; font-weight: 550; color: var(--texte-2); }
  .salle {
    flex-shrink: 0;
    padding: 4px 9px;
    border-radius: var(--rayon-s);
    background: var(--surface-3);
    font-size: 14px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .actuel .salle { background: var(--texte); color: var(--surface); }
  .ligne:not(.actuel) .salle { background: none; color: var(--texte-2); font-size: 13px; font-weight: 600; }
</style>

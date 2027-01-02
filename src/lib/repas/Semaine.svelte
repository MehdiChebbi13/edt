<script>
  import { hauteur, initiale, libelleJour } from './calculs.js'

  let { jours, cible, choisi, aujourdhui, onjour } = $props()

  let repere = $derived(cible ? hauteur(cible, jours, cible) : null)
</script>

<div class="tete">
  <h2>7 derniers jours</h2>
  {#if repere}<span class="legende"><i></i>Objectif {cible} kcal</span>{/if}
</div>
<div class="semaine" style="--repere:{repere}">
  {#each jours as j (j.date)}
    <button class:choisi={j.date === choisi} onclick={() => onjour(j.date)} aria-current={j.date === choisi ? 'date' : undefined} aria-label="{libelleJour(j.date, aujourdhui)}, {j.kcal === null ? 'rien de noté' : `${j.kcal} kcal`}">
      <span class="zone">
        {#if j.kcal === null}<span class="rien"></span>{:else}<span class="barre" style="height:{hauteur(j.kcal, jours, cible) * 100}%"></span>{/if}
      </span>
      <span class="initiale">{initiale(j.date)}</span>
    </button>
  {/each}
  {#if repere}<span class="repere"></span>{/if}
</div>

<style>
  .tete { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 24px 0 10px; }
  h2 { font-size: 20px; font-weight: 600; white-space: nowrap; }
  .legende { display: flex; gap: 8px; align-items: center; font-size: 14px; color: var(--texte-3); }
  .legende i { width: 20px; border-top: 2px dashed var(--texte); }
  .semaine { --haut: 168px; position: relative; display: flex; gap: 10px; }
  .repere { position: absolute; left: 0; right: 0; top: calc(var(--haut) * (1 - var(--repere))); border-top: 1.5px dashed var(--texte); pointer-events: none; }
  button { flex: 1; flex-direction: column; gap: 6px; min-width: 0; min-height: 0; padding: 0; border-radius: 9px; background: none; }
  .zone { display: flex; align-items: flex-end; width: 100%; height: var(--haut); }
  .barre { width: 100%; min-height: 6px; border-radius: 9px; background: #dccdb3; }
  .choisi .barre { background: var(--orange); }
  .rien { width: 6px; height: 6px; margin: 0 auto; border-radius: 50%; background: #c9b797; }
  .initiale { font-size: 14px; font-weight: 500; line-height: 20px; text-transform: uppercase; color: var(--texte-3); }
  .choisi .initiale { font-weight: 700; color: var(--accent); }
</style>

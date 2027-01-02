<script>
  import { hauteur, initiale, libelleJour } from './calculs.js'

  let { jours, cible, choisi, aujourdhui, onjour } = $props()

  let repere = $derived(cible ? hauteur(cible, jours, cible) : null)
</script>

<div class="semaine" style="--repere:{repere}">
  {#if repere}<span class="repere"></span>{/if}
  {#each jours as j (j.date)}
    <button class:choisi={j.date === choisi} onclick={() => onjour(j.date)} aria-current={j.date === choisi ? 'date' : undefined} aria-label="{libelleJour(j.date, aujourdhui)}, {j.kcal === null ? 'rien de noté' : `${j.kcal} kcal`}">
      <span class="zone">
        {#if j.kcal === null}<span class="rien"></span>{:else}<span class="barre" style="height:{hauteur(j.kcal, jours, cible) * 100}%"></span>{/if}
      </span>
      <span class="initiale">{initiale(j.date)}</span>
    </button>
  {/each}
</div>
{#if repere}<p class="legende"><span></span>Objectif {cible} kcal</p>{/if}

<style>
  .semaine { --haut: 92px; position: relative; display: flex; gap: 4px; }
  .repere { position: absolute; left: 0; right: 0; top: calc(8px + var(--haut) * (1 - var(--repere))); border-top: 1px dashed var(--texte-3); pointer-events: none; }
  button { flex: 1; flex-direction: column; gap: 6px; min-width: 0; min-height: 0; padding: 8px 0 4px; background: transparent; }
  .zone { display: flex; align-items: flex-end; justify-content: center; width: 100%; height: var(--haut); }
  .barre { width: 62%; max-width: 34px; min-height: 3px; border-radius: 5px 5px 2px 2px; background: var(--bordure-forte); }
  .choisi .barre { background: var(--accent); }
  .rien { width: 5px; height: 5px; border-radius: 50%; background: var(--bordure-forte); }
  .initiale { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; font-size: 13px; color: var(--texte-2); text-transform: uppercase; }
  .choisi .initiale { background: var(--accent-doux); color: var(--accent); }
  .legende { display: flex; gap: 8px; align-items: center; margin: 6px 4px 0; font-size: 12px; color: var(--texte-3); }
  .legende span { width: 18px; border-top: 1px dashed var(--texte-3); }
</style>

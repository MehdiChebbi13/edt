<script>
  import { MACROS, part } from './calculs.js'

  let { jour } = $props()

  const PERIMETRE = 2 * Math.PI * 42
  let note = $derived(jour.meals.length > 0)
  let partKcal = $derived(part(jour.totals.kcal, jour.targets.kcal))
</script>

<div class="bilan chiffre">
  <div class="anneau">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="42" />
      {#if note && partKcal}<circle class="fait" cx="50" cy="50" r="42" stroke-dasharray="{partKcal * PERIMETRE} {PERIMETRE}" />{/if}
    </svg>
    <div class="centre">
      <strong>{note ? jour.totals.kcal : '—'}</strong>
      <span>{jour.targets.kcal ? `sur ${jour.targets.kcal} kcal` : 'kcal'}</span>
    </div>
  </div>
  <div class="macros">
    {#if note}
      {#each MACROS as { cle, libelle } (cle)}
        {@const p = part(jour.totals[cle], jour.targets[cle])}
        <div>
          <span class="ligne"><span>{libelle}</span><span><b>{jour.totals[cle]}</b>{jour.targets[cle] ? ` / ${jour.targets[cle]}` : ''} g</span></span>
          {#if p !== null}<span class="piste"><span style="width:{p * 100}%"></span></span>{/if}
        </div>
      {/each}
    {:else}
      <p>Aucun repas noté.</p>
    {/if}
  </div>
</div>

<style>
  .bilan { display: flex; gap: 20px; align-items: center; }
  .anneau { position: relative; flex: 0 0 124px; }
  svg { display: block; transform: rotate(-90deg); }
  circle { fill: none; stroke: var(--surface-3); stroke-width: 9; }
  .fait { stroke: var(--accent); stroke-linecap: round; transition: stroke-dasharray 400ms var(--courbe); }
  .centre { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .centre strong { font-size: 25px; font-weight: 800; line-height: 1.1; letter-spacing: -0.02em; }
  .centre span { font-size: 11px; color: var(--texte-2); }
  .macros { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
  .macros p { margin: 0; color: var(--texte-3); }
  .ligne { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 4px; font-size: 13px; color: var(--texte-2); }
  .ligne b { color: var(--texte); }
  .piste { display: block; height: 6px; overflow: hidden; border-radius: 3px; background: var(--surface-3); }
  .piste span { display: block; height: 100%; border-radius: 3px; background: var(--accent); transition: width 400ms var(--courbe); }
</style>

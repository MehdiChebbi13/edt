<script>
  import { MACROS, part, repartition } from './calculs.js'

  let { jour } = $props()

  const RAYON = 64
  const TOUR = 2 * Math.PI * RAYON
  const ECART = 3

  let note = $derived(jour.meals.length > 0)
  let arcs = $derived.by(() => {
    let debut = 0
    return repartition(jour.totals, jour.targets.kcal).map(a => {
      const arc = { ...a, debut: debut * TOUR, longueur: Math.max(0, a.part * TOUR - ECART) }
      debut += a.part
      return arc
    })
  })
</script>

<div class="bilan chiffre">
  <div class="anneau">
    <svg viewBox="0 0 144 144" aria-hidden="true">
      <circle cx="72" cy="72" r={RAYON} />
      {#each arcs as a (a.cle)}<circle cx="72" cy="72" r={RAYON} style="stroke:{a.couleur}" stroke-dasharray="{a.longueur} {TOUR}" stroke-dashoffset={-a.debut} />{/each}
    </svg>
    <div class="centre">
      <strong>{note ? jour.totals.kcal : '—'}</strong>
      <span>{jour.targets.kcal ? `sur ${jour.targets.kcal} kcal` : 'kcal'}</span>
    </div>
  </div>
  <div class="macros">
    {#if note}
      {#each MACROS as { cle, libelle, couleur } (cle)}
        {@const p = part(jour.totals[cle], jour.targets[cle])}
        <div>
          <span class="ligne"><span>{libelle}</span><span class="valeur"><b>{jour.totals[cle]}</b>{jour.targets[cle] ? ` / ${jour.targets[cle]}` : ''} g</span></span>
          {#if p !== null}<span class="piste"><span style="width:{p * 100}%;background:{couleur}"></span></span>{/if}
        </div>
      {/each}
    {:else}
      <p>Aucun repas noté.</p>
    {/if}
  </div>
</div>

<style>
  .bilan { display: flex; gap: 18px; align-items: center; }
  .anneau { position: relative; flex: 0 0 min(144px, 45%); }
  svg { display: block; transform: rotate(-90deg); }
  circle { fill: none; stroke: var(--surface-2); stroke-width: 15; }
  .centre { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .centre strong { font-family: var(--police-titre); font-size: 34px; font-weight: 700; line-height: 1.06; letter-spacing: -0.02em; }
  .centre span { font-size: 13px; line-height: 1.3; color: var(--texte-3); }
  .macros { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 13px; }
  .macros p { margin: 0; color: var(--texte-3); }
  .ligne { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 8px; margin-bottom: 6px; font-size: 14px; line-height: 18px; }
  .valeur { color: var(--texte-3); white-space: nowrap; }
  .valeur b { color: var(--texte); }
  .piste { display: block; height: 6px; overflow: hidden; border-radius: 3px; background: var(--surface-2); }
  .piste span { display: block; height: 100%; border-radius: 3px; }
</style>

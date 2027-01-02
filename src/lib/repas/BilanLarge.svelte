<script>
  import { MACROS, repartition } from './calculs.js'

  let { jour } = $props()

  let note = $derived(jour.meals.length > 0)
  let cible = $derived(jour.targets.kcal)
  let ecart = $derived(cible - jour.totals.kcal)
</script>

<section class="chiffre">
  <div class="haut">
    <p><strong>{note ? jour.totals.kcal : '—'}</strong> {cible ? `sur ${cible} kcal` : 'kcal'}</p>
    {#if note && cible}<span class="reste">{ecart >= 0 ? `reste ${ecart}` : `${-ecart} de plus`}</span>{/if}
  </div>
  <div class="barre" aria-hidden="true">
    {#each repartition(jour.totals, cible) as { cle, couleur, part } (cle)}<span style="width:{part * 100}%;background:{couleur}"></span>{/each}
  </div>
  <div class="macros">
    {#each MACROS as { cle, libelle, couleur } (cle)}
      <div>
        <span class="nom"><i style="background:{couleur}"></i>{libelle}</span>
        <span class="valeur"><b>{note ? jour.totals[cle] : '—'}</b>{jour.targets[cle] ? ` / ${jour.targets[cle]}` : ''} g</span>
      </div>
    {/each}
  </div>
</section>

<style>
  section { display: flex; flex-direction: column; gap: 12px; margin-bottom: 18px; }
  .haut { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  p { margin: 0; font-size: 16px; color: var(--texte-3); }
  strong { margin-right: 4px; font-family: var(--police-titre); font-size: 46px; font-weight: 700; line-height: 1; letter-spacing: -0.03em; color: var(--texte); }
  .reste { font-size: 15px; font-weight: 600; color: var(--accent); }
  .barre { display: flex; gap: 2px; height: 16px; overflow: hidden; border-radius: 8px; background: #e6dac5; }
  .macros { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .macros div { display: flex; flex-direction: column; gap: 1px; }
  .nom { display: flex; align-items: center; gap: 6px; font-size: 14px; line-height: 18px; }
  i { width: 9px; height: 9px; border-radius: 3px; }
  .valeur { font-size: 15px; line-height: 20px; color: var(--texte-3); }
  .valeur b { color: var(--texte); }
</style>

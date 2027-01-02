<script>
  import Cloche from '#lib/changements/Cloche.svelte'
  import CarteCours from '#lib/edt/CarteCours.svelte'
  import { debutJour, formaterDate, formaterHeure } from '#lib/edt/dates.js'
  import { NATURES } from '#lib/partiels/natures.js'
  import Bilan from '#lib/repas/Bilan.svelte'
  import Icone from '#lib/ui/Icone.svelte'

  let { data } = $props()

  let jour = $derived(data.repas.jour)
  // The day of the meals: before 04:00 it is still the day before.
  let date = $derived(jour ? new Date(`${jour.date}T12:00`) : new Date())
  let epreuve = $derived(data.partiels.filter(p => p.fin >= Date.now()).toSorted((a, b) => a.debut - b.debut)[0])
  let jours = $derived(epreuve && Math.round((debutJour(epreuve.debut) - debutJour(new Date())) / 86400000))
</script>

<header class="titre-page">
  <div>
    <h1>Aujourd'hui</h1>
    <p class="date">{formaterDate(date)}</p>
  </div>
  <span class="actions">
    <Cloche />
    <a class="bouton-icone" href="/reglages" aria-label="Réglages"><Icone nom="reglages" taille={23} epaisseur={1.8} /></a>
  </span>
</header>

<div class="pile">
  <CarteCours cours={data.cours} />

  {#if jour}
    <a class="carte bilan" href="/repas" aria-label="Voir les repas du jour"><Bilan {jour} /></a>
  {:else}
    <p class="carte absent"><Icone nom="info" taille={18} />{data.repas.erreur}</p>
  {/if}

  {#if epreuve}
    <a class="epreuve" href="/partiels">
      <span class="texte">
        <span class="nature"><i style="background:{NATURES[epreuve.nature].couleur}"></i>{NATURES[epreuve.nature].libelle}</span>
        <strong>{epreuve.matiereAffichee}</strong>
        <span class="quand">{formaterDate(epreuve.debut)}, {formaterHeure(epreuve.debut)}</span>
      </span>
      <span class="reste chiffre">{#if jours === 0}<b class="mot">Aujourd'hui</b>{:else if jours === 1}<b class="mot">Demain</b>{:else}<b>{jours}</b>jours{/if}</span>
    </a>
  {/if}

  {#if jour?.meals.length}
    <section>
      <div class="tete"><h2>Repas du jour</h2><a href="/repas">Tout voir</a></div>
      {#each jour.meals as repas (repas.n)}
        <a class="repas chiffre" href="/repas">
          <span class="heure">{repas.time ?? ''}</span>
          <span class="nom">{repas.name}</span>
          <span class="kcal"><b>{repas.kcal ?? '—'}</b> kcal</span>
        </a>
      {/each}
    </section>
  {/if}
</div>

<style>
  .titre-page { margin-bottom: 18px; }
  .date { margin: 2px 0 0; font-size: 15px; line-height: 20px; color: var(--texte-3); }
  .date::first-letter, .quand::first-letter { text-transform: uppercase; }
  .actions { display: flex; margin-right: -12px; }
  .actions :global(.bouton-icone) { color: var(--texte); }
  .pile { display: flex; flex-direction: column; gap: 18px; }
  .pile a { color: inherit; text-decoration: none; }
  .bilan { display: block; padding: 18px; }
  .absent { display: flex; gap: 8px; align-items: center; margin: 0; padding: 18px; font-size: 15px; color: var(--texte-3); }
  .epreuve { display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 14px 18px; border-radius: var(--rayon-l); background: var(--surface-3); }
  .texte { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .nature { display: flex; align-items: center; gap: 7px; font-size: 14px; font-weight: 600; color: var(--texte-2); }
  .nature i { width: 10px; height: 10px; border-radius: 3px; }
  .texte strong { font-size: 17px; line-height: 22px; }
  .quand { font-size: 14px; color: var(--texte-2); }
  .reste { flex-shrink: 0; font-size: 14px; text-align: center; color: var(--texte-2); }
  .reste b { display: block; font-family: var(--police-titre); font-size: 34px; line-height: 1; letter-spacing: -0.02em; color: var(--texte); }
  .reste .mot { font-size: 18px; }
  .tete { display: flex; align-items: center; justify-content: space-between; }
  .tete h2 { font-size: 20px; font-weight: 600; }
  .tete a { padding-left: 16px; font-size: 15px; font-weight: 600; line-height: 48px; color: var(--accent); }
  .repas { display: flex; align-items: center; gap: 14px; min-height: 62px; border-top: 1px solid #dfd3bf; }
  .heure { width: 40px; font-size: 14px; color: var(--texte-3); }
  .nom { flex: 1; min-width: 0; overflow: hidden; font-size: 16px; font-weight: 500; white-space: nowrap; text-overflow: ellipsis; }
  .nom::first-letter { text-transform: uppercase; }
  .kcal { font-size: 15px; color: var(--texte-3); }
  .kcal b { color: var(--texte); }
</style>

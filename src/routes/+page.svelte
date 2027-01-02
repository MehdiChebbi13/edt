<script>
  import { goto } from '$app/navigation'
  import Cloche from '#lib/changements/Cloche.svelte'
  import Bandeau from '#lib/edt/Bandeau.svelte'
  import { cleJour, debutJour, formaterDate, formaterHeure } from '#lib/edt/dates.js'
  import { NATURES } from '#lib/partiels/natures.js'
  import Bilan from '#lib/repas/Bilan.svelte'
  import Icone from '#lib/ui/Icone.svelte'

  let { data } = $props()

  // The day of the meals: before 04:00 it is still the day before.
  let date = $derived(data.repas.jour ? new Date(`${data.repas.jour.date}T12:00`) : new Date())
  let prochainCours = $derived(data.cours.filter(c => !c.estEntreprise && c.debut > Date.now()).toSorted((a, b) => a.debut - b.debut)[0])
  let coursAujourdhui = $derived(data.cours.some(c => !c.estEntreprise && cleJour(c.debut) === cleJour(new Date()) && c.fin > Date.now()))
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
    <a class="bouton-icone" href="/reglages" aria-label="Réglages"><Icone nom="reglages" taille={22} /></a>
  </span>
</header>

{#if coursAujourdhui}
  <Bandeau cours={data.cours} onselect={() => goto('/agenda')} />
{:else if prochainCours}
  <a class="carte lien" href="/agenda" style="--couleur:{prochainCours.couleur}">
    <span class="barre"></span>
    <span class="texte">
      <span class="surtitre">Prochain cours</span>
      <strong>{prochainCours.matiereAffichee}</strong>
      <span class="detail">{formaterDate(prochainCours.debut)}, {formaterHeure(prochainCours.debut)}</span>
    </span>
    <Icone nom="droite" taille={18} />
  </a>
{/if}

{#if data.repas.jour}
  <a class="carte repas" href="/repas" aria-label="Voir les repas du jour"><Bilan jour={data.repas.jour} /></a>
{:else}
  <p class="carte absent"><Icone nom="info" taille={16} />{data.repas.erreur}</p>
{/if}

{#if epreuve}
  <a class="carte lien" href="/partiels" style="--couleur:{epreuve.couleur}">
    <span class="barre"></span>
    <span class="texte">
      <span class="surtitre">Prochaine épreuve · {NATURES[epreuve.nature].libelle}</span>
      <strong>{epreuve.matiereAffichee}</strong>
      <span class="detail">{formaterDate(epreuve.debut)}, {formaterHeure(epreuve.debut)}</span>
    </span>
    <span class="reste chiffre">{#if jours === 0}Aujourd'hui{:else if jours === 1}Demain{:else}<b>{jours}</b> jours{/if}</span>
  </a>
{/if}

<style>
  .titre-page { align-items: flex-start; }
  .date { margin: 2px 0 0; font-size: 14px; color: var(--texte-2); }
  .date::first-letter { text-transform: uppercase; }
  .actions { display: flex; margin: -6px -8px 0 0; }
  .carte { margin-top: 12px; color: inherit; text-decoration: none; }
  .lien { display: flex; gap: 12px; align-items: center; min-height: 64px; padding: 10px 14px 10px 10px; }
  .lien > :global(svg) { color: var(--texte-3); }
  .barre { align-self: stretch; width: 4px; border-radius: 2px; background: var(--couleur); }
  .texte { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .surtitre { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--texte-3); }
  .detail { font-size: 13px; color: var(--texte-2); }
  .detail::first-letter { text-transform: uppercase; }
  .repas { display: block; padding: 16px; }
  .absent { display: flex; gap: 8px; align-items: center; margin-bottom: 0; padding: 14px; font-size: 14px; color: var(--texte-2); }
  .reste { font-size: 13px; color: var(--texte-2); text-align: center; }
  .reste b { display: block; font-size: 24px; line-height: 1; color: var(--texte); }
</style>

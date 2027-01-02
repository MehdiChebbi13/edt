<script>
  import { goto, invalidate } from '$app/navigation'
  import Bilan from '#lib/repas/Bilan.svelte'
  import FicheRepas from '#lib/repas/FicheRepas.svelte'
  import Semaine from '#lib/repas/Semaine.svelte'
  import { decalerJour, libelleJour } from '#lib/repas/calculs.js'
  import Icone from '#lib/ui/Icone.svelte'

  const SEUIL_GLISSEMENT = 60

  let { data } = $props()

  let jour = $derived(data.repas.jour)
  let surAujourdhui = $derived(jour?.date === jour?.today)
  let ouvert = $state.raw(null)
  let sansPhoto = $state({})
  let toucher = null

  function aller(date) {
    if (date > jour.today) return
    goto(date === jour.today ? '/repas' : `/repas?date=${date}`, { replaceState: true, noScroll: true, keepFocus: true })
  }

  function finToucher(e) {
    if (!toucher || !jour) return
    const dx = e.changedTouches[0].clientX - toucher.x
    const dy = e.changedTouches[0].clientY - toucher.y
    toucher = null
    if (Math.abs(dx) > SEUIL_GLISSEMENT && Math.abs(dx) > 2 * Math.abs(dy)) aller(decalerJour(jour.date, dx < 0 ? 1 : -1))
  }
</script>

{#if !jour}
  <header class="titre-page"><h1>Repas</h1></header>
  <div class="vide carte">
    <Icone nom="attention" taille={32} epaisseur={1.5} />
    <p>{data.repas.erreur}</p>
    <button onclick={() => invalidate('app:repas')}><Icone nom="actualiser" taille={18} />Réessayer</button>
  </div>
{:else}
  <div
    class="jour"
    ontouchstart={e => (toucher = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)}
    ontouchend={finToucher}
    ontouchcancel={() => (toucher = null)}
  >
    <header class="titre-page">
      <h1>{libelleJour(jour.date, jour.today)}</h1>
      <span class="fleches">
        <button class="bouton-icone" onclick={() => aller(decalerJour(jour.date, -1))} aria-label="Jour précédent"><Icone nom="gauche" /></button>
        <button class="bouton-icone" onclick={() => aller(decalerJour(jour.date, 1))} disabled={surAujourdhui} aria-label="Jour suivant"><Icone nom="droite" /></button>
      </span>
    </header>

    <section class="carte bloc"><Bilan {jour} /></section>

    {#if jour.meals.length}
      <ul>
        {#each jour.meals as repas (repas.n)}
          <li>
            <button class="carte repas" onclick={() => (ouvert = { repas, date: jour.date })}>
              {#if repas.photo && !sansPhoto[repas.photo]}
                <img src="/api/repas/photos/{repas.photo}" alt="" onerror={() => (sansPhoto[repas.photo] = true)} />
              {:else}
                <span class="image"><Icone nom="couverts" taille={22} epaisseur={1.8} /></span>
              {/if}
              <span class="texte">
                <strong>{repas.name}</strong>
                <span class="chiffre">{repas.time ? `${repas.time} · ` : ''}P {repas.protein_g ?? '—'} · G {repas.carbs_g ?? '—'} · L {repas.fat_g ?? '—'}</span>
              </span>
              <span class="kcal chiffre"><b>{repas.kcal ?? '—'}</b> kcal</span>
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="vide carte">{surAujourdhui ? 'Rien de noté pour le moment. Ajoute un repas avec le bouton +.' : 'Rien de noté ce jour-là.'}</p>
    {/if}
  </div>

  <h2 class="section-titre">7 jours</h2>
  <section class="carte bloc">
    <Semaine jours={data.repas.tendance} cible={jour.targets.kcal} choisi={jour.date} aujourdhui={jour.today} onjour={aller} />
  </section>
{/if}

{#if ouvert}
  <FicheRepas repas={ouvert.repas} jour={ouvert.date} onclose={() => (ouvert = null)} />
{/if}

<style>
  h1::first-letter { text-transform: uppercase; }
  .fleches { display: flex; margin-right: -8px; }
  .fleches button { width: 48px; height: 48px; }
  .fleches button:disabled { opacity: 0.3; }
  .bloc { padding: 16px; }
  ul { display: flex; flex-direction: column; gap: 8px; margin: 12px 0 0; padding: 0; list-style: none; }
  .repas { justify-content: flex-start; gap: 12px; width: 100%; min-height: 72px; padding: 8px 14px 8px 8px; font-weight: 400; text-align: left; }
  img, .image { flex: 0 0 56px; width: 56px; height: 56px; border-radius: 10px; background: var(--surface-2); object-fit: cover; }
  .image { display: grid; place-items: center; color: var(--texte-3); }
  .texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .texte strong { overflow-wrap: anywhere; line-height: 1.25; }
  .texte strong::first-letter { text-transform: uppercase; }
  .texte span { font-size: 13px; color: var(--texte-2); }
  .kcal { font-size: 12px; color: var(--texte-2); white-space: nowrap; }
  .kcal b { font-size: 17px; color: var(--texte); }
  .vide { display: flex; flex-direction: column; align-items: center; gap: 10px; margin: 12px 0 0; }
  .vide p { margin: 0; }
  .vide button { min-height: 48px; }
</style>

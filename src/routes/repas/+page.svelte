<script>
  import { goto, invalidate } from '$app/navigation'
  import BilanLarge from '#lib/repas/BilanLarge.svelte'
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
      <h1>Repas</h1>
      <div class="pilule-jour">
        <button onclick={() => aller(decalerJour(jour.date, -1))} aria-label="Jour précédent"><Icone nom="gauche" epaisseur={2.2} /></button>
        <span aria-live="polite">{libelleJour(jour.date, jour.today)}</span>
        <button onclick={() => aller(decalerJour(jour.date, 1))} disabled={surAujourdhui} aria-label="Jour suivant"><Icone nom="droite" epaisseur={2.2} /></button>
      </div>
    </header>

    <BilanLarge {jour} />

    {#if jour.meals.length}
      <ul class="carte">
        {#each jour.meals as repas (repas.n)}
          <li>
            <button class="repas" onclick={() => (ouvert = { repas, date: jour.date })}>
              {#if repas.photo && !sansPhoto[repas.photo]}
                <img src="/api/repas/photos/{repas.photo}" alt="" onerror={() => (sansPhoto[repas.photo] = true)} />
              {:else}
                <span class="image"><Icone nom="couverts" taille={26} epaisseur={1.8} /></span>
              {/if}
              <span class="texte">
                <strong>{repas.name}</strong>
                <span class="detail chiffre">{#if repas.time}<span>{repas.time}</span>{/if}<span>P {repas.protein_g ?? '—'}</span><span>G {repas.carbs_g ?? '—'}</span><span>L {repas.fat_g ?? '—'}</span></span>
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

  <Semaine jours={data.repas.tendance} cible={jour.targets.kcal} choisi={jour.date} aujourdhui={jour.today} onjour={aller} />
{/if}

{#if ouvert}
  <FicheRepas repas={ouvert.repas} jour={ouvert.date} onclose={() => (ouvert = null)} />
{/if}

<style>
  .pilule-jour { min-width: 0; }
  .pilule-jour span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .pilule-jour span::first-letter { text-transform: uppercase; }
  ul { margin: 0; padding: 4px 14px; list-style: none; }
  li + li { border-top: 1px solid var(--surface-2); }
  .repas { justify-content: flex-start; gap: 14px; width: 100%; min-height: 80px; padding: 12px 0; border-radius: 0; background: none; font-weight: 400; text-align: left; }
  img, .image { flex: 0 0 56px; width: 56px; height: 56px; border-radius: 16px; background: #f3e3d3; object-fit: cover; }
  .image { display: grid; place-items: center; color: var(--accent); }
  .texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
  .texte strong { font-size: 16px; font-weight: 600; line-height: 20px; overflow-wrap: anywhere; }
  .texte strong::first-letter { text-transform: uppercase; }
  .detail { display: flex; flex-wrap: wrap; gap: 0 min(11px, 2.5vw); white-space: nowrap; font-size: 14px; line-height: 18px; color: var(--texte-3); }
  .kcal { display: flex; flex-direction: column; font-size: 13px; line-height: 16px; text-align: right; color: var(--texte-3); }
  .kcal b { font-family: var(--police-titre); font-size: 20px; line-height: 23px; color: var(--texte); }
  .vide { display: flex; flex-direction: column; align-items: center; gap: 10px; margin: 0; }
  .vide p { margin: 0; }
  .vide button { min-height: 48px; }
</style>

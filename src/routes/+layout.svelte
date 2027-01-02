<script>
  import '../app.css'
  import { onMount } from 'svelte'
  import { afterNavigate, invalidate } from '$app/navigation'
  import { navigating, page } from '$app/state'
  import { api } from '#lib/api.js'
  import { demarrerSynchro } from '#lib/edt/synchro.svelte.js'
  import { rafraichirCompteur } from '#lib/changements/compteur.svelte.js'
  import AjoutRepas from '#lib/repas/AjoutRepas.svelte'
  import Annonce from '#lib/ui/Annonce.svelte'
  import Icone from '#lib/ui/Icone.svelte'

  let { children } = $props()

  const avant = [
    { href: '/', texte: "Aujourd'hui", icone: 'accueil', pages: ['/', '/changements', '/reglages'] },
    { href: '/agenda', texte: 'Agenda', icone: 'calendrier', pages: ['/agenda'] }
  ]
  const apres = [
    { href: '/repas', texte: 'Repas', icone: 'couverts', pages: ['/repas'] },
    { href: '/partiels', texte: 'Études', icone: 'diplome', pages: ['/partiels', '/notes'] }
  ]

  let connecte = $derived(page.url.pathname !== '/login')
  let ajout = $state(null)

  function ouvrirAjout() {
    const surRepas = page.url.pathname === '/repas'
    const affiche = surRepas ? page.data.repas?.jour : null
    const date = affiche?.date ?? (surRepas ? page.url.searchParams.get('date') : null)
    ajout = { jour: date === affiche?.today ? null : date, aujourdhui: affiche?.today }
  }

  onMount(() => {
    if (!connecte) return
    let arreter = () => {}
    api('/api/reglages')
      .then(r => (arreter = demarrerSynchro(r.intervalle_maj_min)))
      .catch(() => {})
    const visibilite = () => document.hidden || invalidate('app:repas')
    document.addEventListener('visibilitychange', visibilite)
    return () => {
      arreter()
      document.removeEventListener('visibilitychange', visibilite)
    }
  })

  afterNavigate(() => {
    ajout = null
    if (connecte) rafraichirCompteur()
  })
</script>

{#snippet onglet(lien)}
  {@const actif = lien.pages.includes(page.url.pathname)}
  <a href={lien.href} class:actif aria-current={actif ? 'page' : undefined}>
    <span class="pilule"><Icone nom={lien.icone} taille={25} epaisseur={actif ? 1.9 : 1.8} fond={actif ? '#f3cdbd' : 'none'} /></span>
    <span class="texte">{lien.texte}</span>
  </a>
{/snippet}

<div class="app" class:avec-nav={connecte}>
  {#if navigating.to}<div class="chargement" role="progressbar" aria-label="Chargement"></div>{/if}
  <main class:etroit={page.url.pathname !== '/agenda'}>
    {@render children()}
  </main>

  {#if connecte}
    <Annonce />
    <nav aria-label="Navigation principale">
      {#each avant as lien}{@render onglet(lien)}{/each}
      <button class="ajouter" onclick={ouvrirAjout} aria-label="Ajouter un repas"><Icone nom="plus" taille={28} epaisseur={2.6} /></button>
      {#each apres as lien}{@render onglet(lien)}{/each}
    </nav>
  {/if}
</div>

{#if ajout}
  <AjoutRepas jour={ajout.jour} aujourdhui={ajout.aujourdhui} onclose={() => (ajout = null)} />
{/if}

<style>
  .app { display: flex; flex-direction: column; height: 100dvh; }
  main {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: calc(16px + env(safe-area-inset-top)) 20px calc(16px + env(safe-area-inset-bottom));
  }
  .avec-nav main { padding-bottom: 20px; }
  .avec-nav main:not(.etroit) { padding-inline: 8px; }
  nav {
    flex-shrink: 0;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    align-items: center;
    padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--bordure);
    background: var(--surface);
  }
  nav a {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 56px;
    color: var(--texte-3);
    text-decoration: none;
  }
  .pilule { display: grid; }
  .texte { font-size: min(13px, 3.3vw); font-weight: 500; line-height: 1.2; white-space: nowrap; }
  nav a.actif { color: var(--accent); }
  nav a.actif .texte { font-weight: 700; }
  .ajouter {
    justify-self: center;
    width: 56px;
    height: 56px;
    padding: 0;
    border-radius: 20px;
    background: var(--orange);
    color: #fff;
  }
  .chargement {
    position: fixed;
    inset: 0 0 auto;
    z-index: 50;
    height: 3px;
    background: var(--accent);
    transform-origin: left;
    animation: avancer 4s 200ms var(--courbe) both;
  }
  @keyframes avancer { from { transform: scaleX(0); } to { transform: scaleX(0.9); } }

  @media (min-width: 900px) {
    .avec-nav { display: grid; grid-template-columns: 96px 1fr; }
    .avec-nav main { grid-column: 2; grid-row: 1; height: 100dvh; padding: 16px 32px; }
    .avec-nav main.etroit { padding-inline: max(32px, calc((100% - 720px) / 2)); }
    .avec-nav :global(.zone[role='status']) { grid-column: 2; grid-row: 1; align-self: end; }
    nav {
      grid-column: 1;
      grid-row: 1;
      grid-template-columns: 1fr;
      align-content: start;
      gap: 12px;
      padding: 24px 8px;
      border-top: 0;
      border-right: 1px solid var(--bordure);
    }
  }
</style>

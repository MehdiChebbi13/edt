<script>
  import { page } from '$app/state'

  const onglets = [
    { href: '/partiels', texte: 'Examens' },
    { href: '/notes', texte: 'Notes' }
  ]
</script>

<h1>Études</h1>
<nav class="segmente" aria-label="Études">
  {#each onglets as { href, texte }}
    {@const actif = page.url.pathname === href}
    <a {href} class:actif aria-current={actif ? 'page' : undefined} data-sveltekit-replacestate>{texte}</a>
  {/each}
</nav>

<style>
  a {
    flex: 1;
    display: grid;
    place-items: center;
    min-height: 44px;
    border-radius: 12px;
    color: var(--texte-2);
    font-size: 15px;
    font-weight: 500;
    text-decoration: none;
  }
  a.actif { background: var(--surface); color: var(--texte); font-weight: 700; }
  h1 { margin: 4px 0 14px; font-size: 32px; font-weight: 700; letter-spacing: -0.02em; }
  nav { margin-bottom: 14px; }
</style>

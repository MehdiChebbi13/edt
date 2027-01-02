<script>
  import { page } from '$app/state'

  const onglets = [
    { href: '/partiels', texte: 'Examens' },
    { href: '/notes', texte: 'Notes' }
  ]
</script>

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
    min-height: 42px;
    border-radius: 8px;
    color: var(--texte-2);
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
  }
  a.actif { background: var(--surface-3); color: var(--texte); box-shadow: 0 1px 3px #0005; }
</style>

<script>
  import { compteur } from './compteur.svelte.js'
  import Icone from '#lib/ui/Icone.svelte'
</script>

<a class="bouton-icone" href="/changements" aria-label={compteur.nonVus ? `Changements, ${compteur.nonVus} non vus` : 'Changements'}>
  <span>
    <Icone nom="cloche" taille={23} epaisseur={1.8} />
    {#if compteur.nonVus}<b class="chiffre">{compteur.nonVus}</b>{/if}
  </span>
</a>

<style>
  span { position: relative; display: grid; }
  b {
    position: absolute;
    top: -8px;
    left: 11px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    border: 2px solid var(--fond);
    background: var(--accent-plein);
    color: #fff;
    font-size: 10px;
    font-weight: 800;
    line-height: 14px;
    text-align: center;
  }
</style>

<script>
  import { fly } from 'svelte/transition'
  import { annonce } from './annonce.svelte.js'

  function agir() {
    const { faire } = annonce.action
    annonce.action = null
    faire()
  }
</script>

<div class="zone" role="status">
  {#if annonce.texte}
    <div class="annonce" transition:fly={{ y: 20, duration: 180 }}>
      <span>{annonce.texte}</span>
      {#if annonce.action}<button onclick={agir}>{annonce.action.libelle}</button>{/if}
    </div>
  {/if}
</div>

<style>
  .zone { position: relative; z-index: 30; height: 0; }
  .annonce {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 10px;
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    max-width: 480px;
    min-height: 52px;
    margin: 0 auto;
    padding: 2px 6px 2px 16px;
    border-radius: var(--rayon);
    background: var(--texte);
    color: var(--surface);
    box-shadow: var(--ombre);
    font-size: 14px;
  }
  span { padding: 8px 0; overflow-wrap: anywhere; }
  button { min-height: 48px; background: transparent; color: #f3b9a2; }
</style>

<script>
  import { MACROS, lireSaisie } from './calculs.js'
  import Icone from '#lib/ui/Icone.svelte'

  let { valeurs, libelle, onenvoyer, occupe = $bindable(false), secondaire } = $props()

  const vide = { name: '', time: '', kcal: null, protein_g: null, carbs_g: null, fat_g: null }
  let f = $state({ ...vide, ...valeurs, time: valeurs.time ?? '' })
  let erreur = $state('')

  async function envoyer(e) {
    e.preventDefault()
    if (occupe) return
    occupe = true
    erreur = ''
    try {
      await onenvoyer(lireSaisie(f))
    } catch (err) {
      erreur = err.message
    }
    occupe = false
  }
</script>

<form onsubmit={envoyer}>
  <label class="champ">Nom <input class="nom" bind:value={f.name} required maxlength="200" placeholder="Pâtes au thon" /></label>
  <div class="ligne">
    <label class="champ">Calories (kcal) <input type="number" inputmode="numeric" min="0" max="10000" step="1" bind:value={f.kcal} required /></label>
    <label class="champ">Heure <input type="time" bind:value={f.time} /></label>
  </div>
  <div class="ligne">
    {#each MACROS as { cle, libelle, couleur } (cle)}
      <label class="champ"><span class="macro"><i style="background:{couleur}"></i>{libelle} (g)</span><input type="number" inputmode="numeric" min="0" max="1000" step="1" bind:value={f[cle]} required /></label>
    {/each}
  </div>
  {#if erreur}<p class="message-erreur" role="alert"><Icone nom="attention" taille={18} />{erreur}</p>{/if}
  <div class="pied">
    {@render secondaire?.()}
    <button class="bouton-principal" disabled={occupe}>{occupe ? 'Enregistrement…' : libelle}</button>
  </div>
</form>

<style>
  form { display: flex; flex-direction: column; gap: 16px; }
  .ligne { display: flex; gap: 12px; }
  .champ { min-width: 0; }
  .ligne input { width: 100%; font-family: var(--police-titre); font-size: 20px; font-weight: 700; }
  .nom { font-size: 17px; font-weight: 500; }
  .macro { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
  i { flex-shrink: 0; width: 9px; height: 9px; border-radius: 3px; }
  .message-erreur { margin: 0; }
  .pied { display: flex; gap: 12px; margin-top: 8px; }
  .pied .bouton-principal { flex: 1; min-height: 56px; border-radius: 18px; font-size: 17px; }
</style>

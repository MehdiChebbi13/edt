<script>
  import { MACROS, lireSaisie } from './calculs.js'
  import Icone from '#lib/ui/Icone.svelte'

  let { valeurs, libelle, onenvoyer } = $props()

  const vide = { name: '', time: '', kcal: null, protein_g: null, carbs_g: null, fat_g: null }
  let f = $state({ ...vide, ...valeurs, time: valeurs.time ?? '' })
  let erreur = $state('')
  let occupe = $state(false)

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
  <label class="champ">Nom <input bind:value={f.name} required maxlength="200" placeholder="Pâtes au thon" /></label>
  <div class="ligne">
    <label class="champ">Calories (kcal) <input type="number" inputmode="numeric" min="0" max="10000" step="1" bind:value={f.kcal} required /></label>
    <label class="champ">Heure <input type="time" bind:value={f.time} /></label>
  </div>
  <div class="ligne">
    {#each MACROS as { cle, libelle } (cle)}
      <label class="champ">{libelle} (g) <input type="number" inputmode="numeric" min="0" max="1000" step="1" bind:value={f[cle]} required /></label>
    {/each}
  </div>
  {#if erreur}<p class="message-erreur" role="alert"><Icone nom="attention" taille={18} />{erreur}</p>{/if}
  <button class="bouton-principal" disabled={occupe}>{occupe ? 'Enregistrement…' : libelle}</button>
</form>

<style>
  form { display: flex; flex-direction: column; gap: 14px; }
  .ligne { display: flex; gap: 12px; }
  .ligne .champ { min-width: 0; }
  .ligne input { width: 100%; }
  .message-erreur { margin: 0; }
  button { min-height: 50px; font-size: 16px; }
</style>

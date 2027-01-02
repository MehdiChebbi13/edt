<script>
  import { invalidate } from '$app/navigation'
  import { api } from '#lib/api.js'
  import { cleJour, debutJour, formaterDate, formaterHeure } from '#lib/edt/dates.js'
  import { NATURES } from '#lib/partiels/natures.js'
  import { formaterNombre, nomMatiere } from '#lib/notes/libelles.js'
  import Icone from '#lib/ui/Icone.svelte'
  import Calendrier from '#lib/ui/Calendrier.svelte'
  import Sablier from '#lib/ui/Sablier.svelte'
  import OngletsEtudes from '#lib/ui/OngletsEtudes.svelte'

  let { data } = $props()

  let partiels = $derived(data.partiels.filter(p => p.fin >= Date.now()))
  let cours = $derived(data.cours)
  let date = $state('')
  let nature = $state('partiel')
  let perso = $state({ debut: '08:00', fin: '10:00', matiere: '', salle: '' })
  let erreur = $state('')
  let enReglage = $state(null)
  let horsEdt = $state(false)

  let objectifs = $derived(new Map(data.notes.epreuves.map(e => [e.uid, e])))

  let coursDuJour = $derived(cours.filter(c => !c.estEntreprise && !c.partiel && cleJour(c.debut) === date))
  let matieres = $derived([...new Set(cours.filter(c => !c.estEntreprise).map(c => c.matiereAffichee))].sort())

  let prochaine = $derived(partiels[0] ?? null)
  let parJour = $derived.by(() => {
    const groupes = []
    for (const p of partiels.slice(1)) {
      const cle = cleJour(p.debut)
      if (groupes.at(-1)?.cle !== cle) groupes.push({ cle, debut: p.debut, liste: [] })
      groupes.at(-1).liste.push(p)
    }
    return groupes
  })

  const joursRestants = t => Math.round((debutJour(t) - debutJour(new Date())) / 86400000)
  const urgence = jours => (jours <= 2 ? 'urgent' : jours <= 7 ? 'proche' : '')
  const libelleJours = jours => (jours === 0 ? "Aujourd'hui" : jours === 1 ? 'Demain' : `Dans ${jours} jours`)

  async function choisir(c) {
    await api('/api/partiels', { methode: 'POST', corps: { uid: c.uid, nature } })
    date = ''
    await invalidate('app:edt')
  }

  async function creerPerso(e) {
    e.preventDefault()
    const horodatage = heure => new Date(`${date}T${heure}`).getTime()
    const matiere = cours.find(c => c.matiereAffichee === perso.matiere)?.matiere ?? perso.matiere
    try {
      await api('/api/partiels', {
        methode: 'POST',
        corps: { nature, perso: { debut: horodatage(perso.debut), fin: horodatage(perso.fin), matiere, salle: perso.salle } }
      })
    } catch (e) {
      erreur = e.message
      return
    }
    erreur = ''
    date = ''
    horsEdt = false
    perso = { debut: '08:00', fin: '10:00', matiere: '', salle: '' }
    await invalidate('app:edt')
  }

  const pourcent = valeur => `${Math.round(valeur * 100)} %`

  async function regler(uid, matiere, coefficient) {
    try {
      await api('/api/notes/epreuves', { methode: 'PUT', corps: { uid, matiere, coefficient } })
    } catch (e) {
      alert(e.message)
    }
    await invalidate('app:notes')
  }

  async function supprimer(p) {
    await api(`/api/partiels/${p.id}`, { methode: 'DELETE' })
    enReglage = null
    await invalidate('app:edt')
  }
</script>

{#snippet objectifDe(p)}
  {@const objectif = objectifs.get(p.uid)}
  <div class="objectif" class:sans-lien={!objectif?.matiere}>
    <Icone nom="cible" taille={16} />
    <span class="texte-objectif">
      {#if !objectif?.matiere}
        <button class="lier" onclick={() => (enReglage = enReglage === p.uid ? null : p.uid)}>Lier à une matière PRONOTE</button>
      {:else if objectif.besoin == null}
        <span class="faible">Pas d'objectif calculable</span>
      {:else if objectif.besoin > 20}
        <b class="rouge">10 n'est plus atteignable dans l'UE</b>
      {:else if objectif.besoin <= 0}
        <b class="vert">UE validée quelle que soit la note</b>
      {:else}
        Il te faut <b class="chiffre">{formaterNombre(Math.ceil(objectif.besoin * 100) / 100)}</b>
        <span class="faible">· {pourcent(objectif.poidsMatiere)} de la matière · {pourcent(objectif.poidsUe)} de l'UE</span>
      {/if}
    </span>
    {#if objectif?.matiere}
      <button class="bouton-icone petit" onclick={() => (enReglage = enReglage === p.uid ? null : p.uid)} aria-label="Régler l'épreuve" aria-expanded={enReglage === p.uid}>
        <Icone nom="crayon" taille={16} />
      </button>
    {/if}
  </div>
  {#if enReglage === p.uid}
    <div class="reglage">
      <label class="champ">Matière PRONOTE
        <select value={objectif?.liaisonAuto ? '' : objectif?.matiere} onchange={e => regler(p.uid, e.currentTarget.value, objectif?.coefficient ?? 1)}>
          <option value="">Automatique{objectif?.liaisonAuto && objectif.matiere ? ` (${nomMatiere(objectif.matiere)})` : ''}</option>
          {#each data.notes.matieres as m}<option value={m}>{nomMatiere(m)}</option>{/each}
        </select>
      </label>
      <div class="ligne">
        <label class="champ coef">Coefficient <input type="number" step="0.05" min="0.05" value={objectif?.coefficient ?? 1} onchange={e => regler(p.uid, objectif?.liaisonAuto ? '' : objectif?.matiere, Number(e.currentTarget.value))} /></label>
        {#if p.auto}
          <span class="auto"><Icone nom="info" taille={16} />Détectée dans ADE</span>
        {:else}
          <button class="bouton-danger" onclick={() => supprimer(p)}><Icone nom="poubelle" taille={18} />Supprimer</button>
        {/if}
      </div>
    </div>
  {/if}
{/snippet}

<OngletsEtudes />
{#if prochaine}
  {@const jours = joursRestants(prochaine.debut)}
  <article class="carte prochaine {urgence(jours)}" style="--couleur:{prochaine.couleur};--nature:{NATURES[prochaine.nature].couleur}">
    <div class="haut">
      <div class="compte">
        {#if jours <= 1}
          <strong class="mot">{libelleJours(jours)}</strong>
        {:else}
          <strong class="chiffre">{jours}</strong><span>jours</span>
        {/if}
      </div>
      <div class="infos">
        <span class="surtitre">Prochaine épreuve</span>
        <span class="etiquette nature">{NATURES[prochaine.nature].libelle}</span>
        <h2>{prochaine.matiereAffichee}</h2>
        <p class="quand">{formaterDate(prochaine.debut)}</p>
        <p class="details"><span class="chiffre">{formaterHeure(prochaine.debut)} – {formaterHeure(prochaine.fin)}</span>{#if prochaine.salle}<span class="salle"><Icone nom="lieu" taille={14} />{prochaine.salle}</span>{/if}</p>
      </div>
    </div>
    {@render objectifDe(prochaine)}
  </article>
{:else}
  <div class="aucune">
    <Sablier />
    <p><strong>Aucune épreuve à venir</strong>Choisis un type et une date pour en ajouter une.</p>
  </div>
{/if}

{#each parJour as groupe (groupe.cle)}
  {@const jours = joursRestants(groupe.debut)}
  <h3 class="section-titre jour">
    <span>{formaterDate(groupe.debut)}</span>
    <span class="dans {urgence(jours)}">{libelleJours(jours).toLowerCase()}</span>
  </h3>
  {#each groupe.liste as p (p.uid)}
    <article class="carte epreuve" style="--couleur:{p.couleur};--nature:{NATURES[p.nature].couleur}">
      <div class="ligne-epreuve">
        <div class="heures chiffre"><strong>{formaterHeure(p.debut)}</strong><span>{formaterHeure(p.fin)}</span></div>
        <div class="corps">
          <span class="etiquette nature">{NATURES[p.nature].libelle}</span>
          <strong class="nom">{p.matiereAffichee}</strong>
          {#if p.salle}<span class="salle"><Icone nom="lieu" taille={13} />{p.salle}</span>{/if}
        </div>
      </div>
      {@render objectifDe(p)}
    </article>
  {/each}
{/each}

<h3 class="section-titre">Ajouter une épreuve</h3>
<section class="carte ajout">
  <div class="natures">
    {#each Object.entries(NATURES) as [cle, { libelle, couleur }]}
      <button class:actif={nature === cle} style="--nature:{couleur}" aria-pressed={nature === cle} onclick={() => (nature = cle)}><span class="point"></span>{libelle}</button>
    {/each}
  </div>
  <Calendrier bind:valeur={date} />

  {#if date}
    <p class="aide">{formaterDate(new Date(`${date}T12:00`))} : choisis le cours concerné.</p>
    {#each coursDuJour as c (c.uid)}
      <button class="choix-cours" style="--couleur:{c.couleur}" onclick={() => choisir(c)}>
        <span class="barre"></span>
        <span class="texte"><strong>{c.matiereAffichee}</strong><span class="chiffre">{formaterHeure(c.debut)}–{formaterHeure(c.fin)}{c.type ? ` · ${c.type}` : ''}{c.salle ? ` · ${c.salle}` : ''}</span></span>
        <Icone nom="plus" taille={18} />
      </button>
    {:else}
      <p class="aide">Aucun cours ce jour-là.</p>
    {/each}

    <button class="bouton-fantome hors-edt" onclick={() => (horsEdt = !horsEdt)} aria-expanded={horsEdt}>
      <Icone nom={horsEdt ? 'bas' : 'droite'} taille={16} />Épreuve hors emploi du temps
    </button>
    {#if horsEdt}
      <form onsubmit={creerPerso}>
        <div class="ligne">
          <label class="champ">Début <input type="time" bind:value={perso.debut} required /></label>
          <label class="champ">Fin <input type="time" bind:value={perso.fin} required /></label>
        </div>
        <label class="champ">Matière <input bind:value={perso.matiere} list="matieres" required /></label>
        <datalist id="matieres">
          {#each matieres as m}<option value={m}></option>{/each}
        </datalist>
        <label class="champ">Salle <input bind:value={perso.salle} placeholder="Optionnelle" /></label>
        {#if erreur}<p class="message-erreur"><Icone nom="attention" taille={18} />{erreur}</p>{/if}
        <button class="bouton-principal creer">Créer l'épreuve</button>
      </form>
    {/if}
  {:else}
    <button class="bouton-principal creer" disabled>Choisis une date</button>
  {/if}
</section>

<style>
  .prochaine { margin-bottom: 8px; padding: 16px 18px; background: var(--surface-3); }
  .haut { display: flex; gap: 16px; align-items: flex-start; }
  .compte {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 76px;
    padding: 10px 8px;
    border-radius: var(--rayon);
    background: var(--surface);
  }
  .compte strong { font-family: var(--police-titre); font-size: 38px; font-weight: 700; line-height: 1; letter-spacing: -0.03em; }
  .compte strong.mot { font-size: 16px; line-height: 1.2; text-align: center; }
  .compte span { margin-top: 2px; font-size: 13px; font-weight: 600; color: var(--texte-2); }
  .proche .compte strong, .dans.proche { color: var(--accent); }
  .urgent .compte strong, .dans.urgent { color: var(--danger); }
  .infos { flex: 1; min-width: 0; }
  .surtitre { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 600; color: var(--texte-2); }
  .nature { background: color-mix(in srgb, var(--nature) 75%, var(--texte)); color: #fff; }
  h2 { margin: 6px 0 2px; font-size: 21px; font-weight: 700; }
  .quand { margin: 0; font-size: 14px; font-weight: 600; color: var(--texte); }
  .quand::first-letter { text-transform: uppercase; }
  .details { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 2px 0 0; font-size: 14px; color: var(--texte-2); }
  .salle { display: inline-flex; gap: 4px; align-items: center; color: var(--texte-2); }
  .objectif {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-top: 12px;
    padding: 8px 4px 8px 12px;
    border-radius: var(--rayon-s);
    background: var(--surface-2);
    color: var(--texte-3);
    font-size: 14px;
  }
  .texte-objectif { flex: 1; min-width: 0; color: var(--texte); }
  .texte-objectif b { font-size: 16px; }
  .faible { color: var(--texte-3); font-size: 13px; }
  .objectif.sans-lien { padding: 4px 4px 4px 12px; background: transparent; }
  .lier { min-height: 32px; padding: 0; background: none; color: var(--texte-3); font-size: 13px; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; }
  .rouge { color: var(--danger); }
  .vert { color: var(--succes); }
  .bouton-icone.petit { width: 36px; min-width: 36px; min-height: 36px; }
  .reglage { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
  .reglage .ligne { display: flex; gap: 10px; align-items: flex-end; }
  .reglage .coef { flex: 0 0 120px; }
  .reglage input { width: 100%; }
  .reglage .bouton-danger { flex: 1; min-height: 44px; }
  .auto { flex: 1; display: flex; gap: 6px; align-items: center; min-height: 44px; font-size: 13px; color: var(--texte-3); }
  .jour { display: flex; justify-content: space-between; gap: 8px; }
  .jour span:first-child::first-letter { text-transform: uppercase; }
  .dans { font-family: inherit; font-size: 14px; color: var(--texte-3); }
  .epreuve { margin-bottom: 8px; padding: 14px 16px; }
  .ligne-epreuve { display: flex; gap: 14px; align-items: flex-start; }
  .heures { display: flex; flex-direction: column; align-items: flex-end; min-width: 44px; padding-top: 1px; }
  .heures strong { font-size: 15px; }
  .heures span { font-size: 13px; color: var(--texte-2); }
  .corps { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .corps .etiquette { align-self: flex-start; }
  .nom { font-size: 15px; }
  .corps .salle { font-size: 13px; }
  .epreuve .objectif { margin-top: 10px; }
  .prochaine .objectif { background: var(--surface); }
  .aucune { display: flex; gap: 16px; align-items: center; padding: 16px 18px; border-radius: var(--rayon-l); background: var(--surface-3); }
  .aucune p { margin: 0; font-size: 15px; line-height: 20px; color: var(--texte-2); }
  .aucune strong { display: block; margin-bottom: 2px; font-size: 17px; line-height: 22px; color: var(--texte); }
  .ajout { display: flex; flex-direction: column; gap: 12px; padding: 14px; }
  .natures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .natures button { gap: 8px; min-height: 44px; padding: 0; border-radius: 14px; background: none; font-size: 15px; color: var(--texte-2); }
  .natures .actif { background: var(--accent-doux); color: var(--texte); }
  .natures .point { width: 10px; height: 10px; border-radius: 3px; background: var(--nature); }
  .aide { margin: 0; font-size: 14px; color: var(--texte-3); }
  .aide::first-letter { text-transform: uppercase; }
  .choix-cours {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: flex-start;
    min-height: 56px;
    padding: 8px 12px 8px 8px;
    background: var(--surface-2);
    font-weight: 400;
    text-align: left;
  }
  .choix-cours .barre { align-self: stretch; width: 4px; border-radius: 2px; background: var(--couleur); }
  .choix-cours .texte { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .choix-cours .texte span { font-size: 13px; color: var(--texte-2); }
  .hors-edt { justify-content: flex-start; padding: 0 4px; }
  form { display: flex; flex-direction: column; gap: 12px; }
  .ligne { display: flex; gap: 12px; }
  .ligne input { width: 100%; }
  .creer { width: 100%; min-height: 52px; border-radius: 18px; font-size: 16px; }
</style>

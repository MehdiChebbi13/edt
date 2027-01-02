<script>
  import { onMount } from 'svelte'
  import { ajouterJours, cleJour, estAujourdhui, formaterHeure, heureDecimale } from './dates.js'
  import { NATURES } from '#lib/partiels/natures.js'
  import { LIBELLES_CHANGEMENT } from '#lib/changements/libelles.js'
  import { HAUTEUR_ENTETE } from './mesures.js'
  import { salleCourte } from './salle.js'

  let { cours, debut, jours, conges, heureMin, heureMax, hauteurHeure, onselect, oncreer } = $props()

  let maintenant = $state(Date.now())
  let appui = null

  function debutAppui(e, date) {
    if (e.target !== e.currentTarget || (e.pointerType === 'mouse' && e.button !== 0)) return
    const rect = e.currentTarget.getBoundingClientRect()
    const heure = heureMin + ((e.clientY - rect.top) / rect.height) * (heureMax - heureMin)
    const minutes = Math.min(Math.floor(heure * 2) * 30, (heureMax - 1) * 60)
    appui = { x: e.clientX, y: e.clientY, minuteur: setTimeout(() => {
      appui = null
      navigator.vibrate?.(30)
      oncreer?.(date, minutes)
    }, 500) }
  }

  function bougerAppui(e) {
    if (appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 10) finAppui()
  }

  function finAppui() {
    if (appui) clearTimeout(appui.minuteur)
    appui = null
  }

  onMount(() => {
    const minuteur = setInterval(() => (maintenant = Date.now()), 30000)
    return () => clearInterval(minuteur)
  })

  function placer(liste) {
    const resultat = []
    let groupe = []
    let voies = []
    let finGroupe = 0
    const fermerGroupe = () => {
      for (const c of groupe) c.nbVoies = voies.length
      groupe = []
      voies = []
    }
    for (const c of [...liste].sort((a, b) => a.debut - b.debut)) {
      if (c.debut >= finGroupe) fermerGroupe()
      let voie = voies.findIndex(fin => fin <= c.debut)
      if (voie === -1) voie = voies.push(0) - 1
      voies[voie] = c.fin
      const place = { ...c, voie }
      groupe.push(place)
      resultat.push(place)
      finGroupe = Math.max(finGroupe, c.fin)
    }
    fermerGroupe()
    return resultat
  }

  let colonnes = $derived(
    Array.from({ length: jours }, (_, i) => {
      const date = ajouterJours(debut, i)
      const lendemain = ajouterJours(debut, i + 1)
      return {
        date,
        aujourdhui: estAujourdhui(date),
        conge: conges.includes(cleJour(date)),
        journee: cours.filter(c => c.evenement?.journee && c.debut >= date.getTime() && c.debut < lendemain.getTime()),
        cours: placer(cours.filter(c => !c.evenement?.journee && c.debut >= date.getTime() && c.debut < lendemain.getTime()))
      }
    })
  )

  let ligneMaintenant = $derived(((heureDecimale(maintenant) - heureMin) / (heureMax - heureMin)) * 100)

  const position = c => {
    const total = heureMax - heureMin
    const haut = Math.max(heureDecimale(c.debut), heureMin)
    return `top:calc(${((haut - heureMin) / total) * 100}% + 1px);` +
      `height:calc(${((heureDecimale(c.fin) - haut) / total) * 100}% - 2px);` +
      `left:${(c.voie / c.nbVoies) * 100}%;width:${100 / c.nbVoies}%;--couleur:${c.couleur}`
  }

  function mesurer(c) {
    const hauteur = (heureDecimale(c.fin) - Math.max(heureDecimale(c.debut), heureMin)) * hauteurHeure - 2
    const ligne = jours >= 7 ? 12 : jours >= 5 ? 14 : jours === 1 ? 19 : 16
    const badges = c.partiel || c.changement || c.memo ? 16 : 0
    const salle = c.salle ? (jours === 1 ? 20 : jours >= 7 ? 12 : jours >= 5 ? 14 : 17) : 0
    const horaire = jours < 5 && hauteur >= 66 ? (jours === 1 ? 18 : 15) : 0
    const avecSalle = hauteur - 9 - badges - horaire - salle >= ligne
    const dispo = hauteur - 9 - badges - horaire - (avecSalle ? salle : 0)
    return {
      enLigne: hauteur < 32,
      lignes: Math.max(1, Math.floor(dispo / ligne)),
      horaire: horaire > 0,
      salle: avecSalle
    }
  }
</script>

<div class="grille" class:compacte={jours >= 5} class:large={jours === 1} class:semaine={jours === 7} style="--colonnes:{jours};--heures:{heureMax - heureMin};--h:{hauteurHeure}px;--entete:{HAUTEUR_ENTETE}px">
  {#each colonnes as colonne}
    <div class="entete" class:aujourdhui={colonne.aujourdhui}>
      <span class="nom-jour">{colonne.date.toLocaleDateString('fr-FR', { weekday: jours === 1 ? 'long' : 'short' }).replace('.', '')}</span>
      <span class="numero chiffre">{colonne.date.getDate()}</span>
    </div>
  {/each}

  {#each colonnes as colonne}
    <div
      class="jour"
      class:aujourdhui={colonne.aujourdhui}
      class:conge={colonne.conge}
      role="presentation"
      onpointerdown={e => debutAppui(e, colonne.date)}
      onpointermove={bougerAppui}
      onpointerup={finAppui}
      onpointercancel={finAppui}
      onpointerleave={finAppui}
      oncontextmenu={e => e.preventDefault()}
    >
      {#if colonne.journee.length}
        <div class="journee">
          {#each colonne.journee as c (c.uid)}
            <button class="evenement-journee" style="--couleur:{c.couleur}" onclick={() => onselect(c)}>{c.matiereAffichee}</button>
          {/each}
        </div>
      {/if}
      {#each colonne.cours as c (c.uid)}
        {@const m = mesurer(c)}
        <button
          class="cours"
          class:entreprise={c.estEntreprise}
          class:partiel={c.partiel}
          class:en-ligne={m.enLigne}
          style="{position(c)}{c.partiel ? `;--epreuve:${NATURES[c.partiel.nature].couleur}` : ''};--lignes:{m.lignes}"
          onclick={() => onselect(c)}
        >
          {#if c.estEntreprise}
            <span class="libelle-entreprise">{colonne.conge ? 'Congé' : 'Entreprise'}</span>
          {:else if m.enLigne}
            <strong>{c.matiereAffichee}</strong>
            {#if c.salle}<span class="salle-ligne chiffre">{salleCourte(c.salle)}</span>{/if}
          {:else}
            <span class="contenu">
              {#if c.partiel || c.changement || c.memo}
                <span class="badges">
                  {#if c.partiel}<span class="badge epreuve">{NATURES[c.partiel.nature].libelle}</span>{/if}
                  {#if c.changement}<span class="badge jaune">{LIBELLES_CHANGEMENT[c.changement]}</span>{/if}
                  {#if c.memo}<span class="badge memo">Note</span>{/if}
                </span>
              {/if}
              <strong>{c.matiereAffichee}</strong>
              {#if m.horaire}<span class="horaire chiffre">{formaterHeure(c.debut)}–{formaterHeure(c.fin)}{c.type ? ` · ${c.type}` : ''}</span>{/if}
            </span>
            {#if c.salle && m.salle}<span class="salle chiffre">{salleCourte(c.salle)}</span>{/if}
          {/if}
        </button>
      {/each}
      {#if colonne.aujourdhui && ligneMaintenant >= 0 && ligneMaintenant <= 100}
        <div class="maintenant" style="top:{ligneMaintenant}%"></div>
      {/if}
    </div>
  {/each}
</div>

<style>
  .grille {
    display: grid;
    grid-template-columns: repeat(var(--colonnes), minmax(0, 1fr));
    grid-template-rows: var(--entete) calc(var(--heures) * var(--h));
    gap: 0 4px;
  }
  .entete {
    position: sticky;
    top: 0;
    z-index: 3;
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 5px;
    line-height: 28px;
    background: var(--fond);
    box-shadow: 0 0 0 4px var(--fond);
  }
  .nom-jour { font-size: 13px; color: var(--texte-3); }
  .nom-jour::first-letter { text-transform: uppercase; }
  .semaine .entete { gap: 2px; }
  .semaine .nom-jour { font-size: min(11px, 2.7vw); }
  .semaine .numero { font-size: min(17px, 4vw); }
  .numero { font-family: var(--police-titre); font-size: 20px; font-weight: 700; }
  .entete.aujourdhui span { color: var(--accent); }
  .jour {
    position: relative;
    border-radius: 10px;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  /* Hour lines, continued over the gap between two days. */
  .jour::before {
    content: '';
    position: absolute;
    inset: 0 -4px 0 0;
    background: repeating-linear-gradient(var(--bordure) 0 1px, transparent 1px var(--h));
    pointer-events: none;
  }
  .jour.aujourdhui { background: #d977570f; }
  .jour.conge { opacity: 0.45; }
  .journee { position: absolute; top: 0; left: 0; right: 0; z-index: 2; display: flex; flex-direction: column; gap: 2px; }
  .evenement-journee {
    display: block;
    min-height: 20px;
    padding: 2px 6px;
    border-radius: 7px;
    background: color-mix(in srgb, var(--couleur) 34%, var(--surface));
    color: color-mix(in srgb, var(--couleur) 30%, var(--texte));
    font-size: 11px;
    font-weight: 700;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cours {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: space-between;
    gap: 0;
    min-height: 0;
    overflow: hidden;
    padding: 5px 3px 4px 6px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--couleur) 30%, var(--surface));
    color: color-mix(in srgb, var(--couleur) 30%, var(--texte));
    font-size: 12px;
    font-weight: 400;
    text-align: left;
  }
  .cours:active { transform: none; filter: brightness(0.96); }
  .contenu { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
  .cours strong {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--lignes);
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    line-height: 16px;
    letter-spacing: -0.01em;
    -webkit-hyphens: auto;
    hyphens: auto;
    overflow-wrap: break-word;
  }
  .horaire { font-size: 12px; line-height: 15px; }
  .salle { flex-shrink: 0; overflow: hidden; font-size: 13px; font-weight: 700; line-height: 17px; white-space: nowrap; text-overflow: ellipsis; }
  .cours.en-ligne { flex-direction: row; align-items: center; gap: 4px; padding: 0 5px; }
  .cours.en-ligne strong { -webkit-line-clamp: 1; flex: 1; min-width: 0; font-size: 11px; white-space: nowrap; text-overflow: ellipsis; display: block; }
  .salle-ligne { flex-shrink: 0; font-size: 10px; font-weight: 700; }
  .compacte .cours strong, .compacte .salle { font-size: 12px; line-height: 14px; }
  .semaine .cours { padding: 4px 2px 3px 4px; }
  .semaine .cours strong, .semaine .salle { font-size: 10px; line-height: 12px; }
  .large .cours { padding: 7px 10px 6px; }
  .large .cours strong { font-size: 16px; line-height: 19px; }
  .large .horaire { font-size: 13px; line-height: 18px; }
  .large .salle { font-size: 15px; line-height: 20px; }
  .cours.entreprise { background: #e6dac5; color: var(--texte-2); }
  .libelle-entreprise { overflow: hidden; font-size: min(12px, 3vw); font-weight: 600; line-height: 14px; letter-spacing: -0.02em; }
  .semaine .libelle-entreprise { font-size: min(10px, 2.4vw); }
  .cours.partiel { box-shadow: inset 0 0 0 2px var(--epreuve); }
  .badges { display: flex; flex-wrap: wrap; gap: 2px; margin-bottom: 2px; }
  .badge {
    padding: 0 4px;
    border-radius: 4px;
    background: var(--surface);
    color: var(--texte);
    font-size: 10px;
    font-weight: 700;
    line-height: 14px;
  }
  .badge.epreuve { background: color-mix(in srgb, var(--epreuve) 75%, var(--texte)); color: #fff; }
  .badge.jaune { background: var(--alerte-doux); color: #573c06; }
  .maintenant {
    position: absolute;
    left: -4px;
    right: 0;
    height: 2px;
    background: var(--maintenant);
    pointer-events: none;
    z-index: 2;
  }
  .maintenant::before {
    content: '';
    position: absolute;
    left: -2px;
    top: -4px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--maintenant);
  }
</style>

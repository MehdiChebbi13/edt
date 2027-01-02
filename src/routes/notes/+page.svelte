<script>
  import { invalidate } from '$app/navigation'
  import { api } from '#lib/api.js'
  import { estAujourdhui, formaterHeure } from '#lib/edt/dates.js'
  import { formaterNombre, nomMatiere, nomUe } from '#lib/notes/libelles.js'
  import { MINIMUM_MATIERE } from '#lib/notes/moyennes.js'
  import Icone from '#lib/ui/Icone.svelte'
  import OngletsEtudes from '#lib/ui/OngletsEtudes.svelte'

  const ETATS = {
    validee: { libelle: 'Validée', resume: n => `${n} UE validée${n > 1 ? 's' : ''}`, ton: 'ok' },
    voie: { libelle: 'En bonne voie', resume: n => `${n} en bonne voie`, ton: 'ok' },
    'sous-moyenne': { libelle: 'Moyenne < 10', resume: n => `${n} sous 10`, ton: 'ko' },
    'sous-minimum': { libelle: `Matière < ${MINIMUM_MATIERE}`, resume: n => `${n} avec une matière < ${MINIMUM_MATIERE}`, ton: 'ko' },
    vide: { libelle: 'Pas de note', resume: n => `${n} sans note`, ton: '' }
  }

  let { data } = $props()

  let releve = $derived(data.releve)
  let choisie = $state(null)
  let parDefaut = $derived(releve.periodes.findLast(p => p.ues.some(u => u.statut !== 'vide'))?.libelle ?? releve.periodes[0]?.libelle)
  let active = $derived(releve.periodes.find(p => p.libelle === (choisie ?? parDefaut)) ?? { libelle: null, ues: [] })
  let actualisation = $state(false)
  let ajoutPour = $state(null)
  let saisie = $state({ note: '', bareme: 20, coefficient: 1, libelle: '' })
  let erreur = $state('')
  let ouverte = $state(null)

  let derniereMaj = $derived(releve.derniereMaj ? new Date(releve.derniereMaj) : null)
  let comptes = $derived(Object.keys(ETATS).map(e => [e, active.ues.filter(u => etat(u) === e).length]).filter(([, n]) => n))
  let aDesManuelles = $derived(active.ues.some(u => u.matieres.some(m => m.notes.some(n => n.manuelle))))

  const moyenne = valeur => (valeur === null || valeur === undefined ? '—' : formaterNombre(Math.round(valeur * 100) / 100))
  const ecart = valeur => `${valeur > 0 ? '+' : valeur < 0 ? '−' : ''}${formaterNombre(Math.abs(Math.round(valeur * 100) / 100))}`
  const etat = ue => (ue.statut === 'ok' ? (ue.besoin === null ? 'validee' : 'voie') : ue.statut)
  const niveauNote = n => (n.note / n.bareme < MINIMUM_MATIERE / 20 ? 'danger' : n.note / n.bareme < 0.5 ? 'alerte' : '')
  const nomUeLisible = libelle => nomUe(libelle).replace(/\s*&\s*/g, ' & ')
  const niveau = m => (m.coefficient === 0 || m.moyenne === null ? '' : m.moyenne < MINIMUM_MATIERE ? 'danger' : m.moyenne < 10 ? 'alerte' : '')

  function basculer(matiere) {
    ouverte = ouverte === matiere.libelle ? null : matiere.libelle
    ajoutPour = null
  }

  async function actualiser() {
    actualisation = true
    await api('/api/notes/synchro', { methode: 'POST' }).catch(() => {})
    await invalidate('app:notes')
    actualisation = false
  }

  function ouvrirAjout(matiere) {
    ajoutPour = ajoutPour === matiere.libelle ? null : matiere.libelle
    saisie = { note: '', bareme: 20, coefficient: 1, libelle: '' }
    erreur = ''
  }

  async function ajouter(e) {
    e.preventDefault()
    try {
      await api('/api/notes/manuelles', { methode: 'POST', corps: { periode: active.libelle, matiere: ajoutPour, ...saisie } })
    } catch (err) {
      erreur = err.message
      return
    }
    ajoutPour = null
    await invalidate('app:notes')
  }

  async function supprimer(note) {
    await api(`/api/notes/manuelles/${note.id}`, { methode: 'DELETE' })
    await invalidate('app:notes')
  }
</script>

<OngletsEtudes />
{#snippet lecture()}
  <div class="lecture">
    <span>{#if actualisation}Lecture de PRONOTE…{:else if derniereMaj}PRONOTE lu {estAujourdhui(derniereMaj) ? "aujourd'hui" : `le ${derniereMaj.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`} à {formaterHeure(derniereMaj)}{:else}PRONOTE pas encore lu{/if}</span>
    {#if comptes.length === 1}<span class="seul">{ETATS[comptes[0][0]].resume(comptes[0][1])}</span>{/if}
    <button class="bouton-icone" onclick={actualiser} disabled={actualisation} aria-label="Actualiser depuis PRONOTE">
      <span class="rotation" class:tourne={actualisation}><Icone nom="actualiser" taille={21} /></span>
    </button>
  </div>
{/snippet}

{#if releve.erreur}<p class="message-erreur"><Icone nom="attention" taille={18} />{releve.erreur}</p>{/if}

{#if releve.periodes.length > 1}
  <div class="periodes">
    {#each releve.periodes as p (p.libelle)}
      <button class:actif={p.libelle === active.libelle} onclick={() => (choisie = p.libelle)}><span>{p.libelle}</span></button>
    {/each}
  </div>
{/if}

{#if active.general}
  {@const g = active.general}
  <div class="bilan chiffre">
    <div class="principal">
      <span>Moyenne générale</span>
      <div>
        <span class="valeur"><strong>{moyenne(g.moyenne)}</strong>/20</span>
        {#if g.moyenne !== null && g.promo !== null}<span class="ecart">{ecart(g.moyenne - g.promo)} par rapport<br />à la promo</span>{/if}
      </div>
    </div>
    {#if g.rang || g.promo !== null || g.ectsMax || g.annuel.moyenne !== null}
      <div class="suite">
        <div class="chiffres">
          {#if g.rang}<span>Rang<span><b>{g.rang}</b>/{g.rangMax}</span></span>{/if}
          {#if g.promo !== null}<span>Moy. promo<span><b>{moyenne(g.promo)}</b></span></span>{/if}
          {#if g.ectsMax}<span>ECTS<span><b>{g.ects ?? 0}</b>/{g.ectsMax}</span></span>{/if}
        </div>
        {#if g.annuel.moyenne !== null}
          <div class="annuel">
            <span>Année</span>
            <span><b>{moyenne(g.annuel.moyenne)}</b>/20</span>
            {#if g.annuel.ectsMax}<span><b>{g.annuel.ects ?? 0}</b>/{g.annuel.ectsMax} ECTS</span>{/if}
          </div>
        {/if}
      </div>
    {/if}
  </div>
{/if}

{@render lecture()}

{#if comptes.length > 1}
  <p class="resume">
    {#each comptes as [e, n] (e)}<span class={ETATS[e].ton}><i></i>{ETATS[e].resume(n)}</span>{/each}
  </p>
{/if}

{#each active.ues as ue (ue.libelle)}
  {@const e = etat(ue)}
  <section class="carte ue {ETATS[e].ton}" class:sans-note={e === 'vide'}>
    <header>
      <div class="titre-ue">
        <h2>{nomUeLisible(ue.libelle)}</h2>
        <span class="meta chiffre">Coef {formaterNombre(ue.coefficient)}{ue.ects ? `, ${formaterNombre(ue.ects)} ECTS` : ''}</span>
      </div>
      <div class="note-ue">
        {#if e !== 'vide'}<strong class="chiffre">{moyenne(ue.moyenne)}</strong>{/if}
        <span class="statut">{ETATS[e].libelle}</span>
      </div>
    </header>
    {#if ue.besoin !== null && (e !== 'vide' || ue.besoin > 20)}
      <p class="besoin" class:impossible={ue.besoin > 20}>
        <Icone nom={ue.besoin > 20 ? 'attention' : 'cible'} taille={16} />
        <span>{#if ue.besoin > 20}10 n'est plus atteignable dans cette UE{:else}Il te faut <b class="chiffre">{moyenne(ue.besoin)}</b> sur ce qui reste : {ue.restant.map(nomMatiere).join(', ')}{/if}</span>
      </p>
    {/if}

    {#each ue.matieres as matiere (matiere.libelle)}
      {@const ouvert = ouverte === matiere.libelle}
      {@const b = matiere.bulletin}
      <div class="matiere" class:sans-poids={matiere.coefficient === 0} class:ouvert>
        <button class="ligne" onclick={() => basculer(matiere)} aria-expanded={ouvert}>
          <span class="nom">{nomMatiere(matiere.libelle)}<small class="chiffre">Coef {formaterNombre(matiere.coefficient)}{matiere.coefficient === 0 ? ', non comptée' : ''}{matiere.depuisBulletin && !matiere.notes.length && matiere.moyenne !== null ? ', moyenne du bulletin' : ''}</small></span>
          <span class="moyenne-matiere chiffre {niveau(matiere)}">{moyenne(matiere.moyenne)}</span>
          <span class="chevron" class:tourne={ouvert}><Icone nom="bas" taille={18} epaisseur={2.2} /></span>
        </button>
        {#if matiere.notes.length}
          <div class="notes">
            {#each matiere.notes as note (note.id)}
              <span class="note chiffre {niveauNote(note)}" class:manuelle={note.manuelle}>
                <b>{formaterNombre(note.note)}</b>{#if note.bareme !== 20}<span class="discret">/{formaterNombre(note.bareme)}</span>{/if}
                {#if note.coefficient !== 1}<span class="discret">×{formaterNombre(note.coefficient)}</span>{/if}
                {#if note.libelle}<span class="discret">{note.libelle}</span>{/if}
                {#if note.manuelle && ouvert}<button class="retirer" onclick={() => supprimer(note)} aria-label="Supprimer cette note"><Icone nom="fermer" taille={12} epaisseur={2.5} /></button>{/if}
              </span>
            {/each}
            {#if matiere.depuisBulletin}<span class="source">Moyenne du bulletin</span>{/if}
          </div>
        {/if}
        {#if ouvert}
          <div class="detail">
            {#if b}
              <div class="mini-stats chiffre">
                {#if b.rang}<span><b>{b.rang}<small>/{b.rangMax}</small></b>Rang</span>{/if}
                {#if b.promo.moyenne !== null}<span><b>{moyenne(b.promo.moyenne)}</b>Moy. promo</span>{/if}
                {#if b.promo.min !== null}<span><b>{moyenne(b.promo.min)}</b>Min promo</span>{/if}
                {#if b.promo.max !== null}<span><b>{moyenne(b.promo.max)}</b>Max promo</span>{/if}
                {#if b.absences && b.absences !== '0h00'}<span><b>{b.absences}</b>Absences</span>{/if}
              </div>
            {/if}
            {#if ajoutPour === matiere.libelle}
              <form onsubmit={ajouter}>
                <label class="champ">Note <input type="number" inputmode="decimal" step="0.01" min="0" bind:value={saisie.note} required /></label>
                <label class="champ">Sur <input type="number" inputmode="decimal" step="0.01" min="1" bind:value={saisie.bareme} required /></label>
                <label class="champ">Coef <input type="number" inputmode="decimal" step="0.01" min="0" bind:value={saisie.coefficient} required /></label>
                <label class="champ large">Origine <input bind:value={saisie.libelle} placeholder="Moodle, TP…" /></label>
                {#if erreur}<p class="message-erreur large"><Icone nom="attention" taille={18} />{erreur}</p>{/if}
                <button type="button" class="bouton-fantome" onclick={() => ouvrirAjout(matiere)}>Annuler</button>
                <button class="bouton-principal">Ajouter</button>
              </form>
            {:else}
              <button class="ajouter" onclick={() => ouvrirAjout(matiere)}><Icone nom="plus" taille={14} epaisseur={2.5} />Ajouter une note (Moodle, TP…)</button>
            {/if}
          </div>
        {/if}
      </div>
    {/each}
  </section>
{:else}
  <div class="vide carte">
    <Icone nom="diplome" taille={32} epaisseur={1.5} />
    <p>Aucune note récupérée pour l'instant.</p>
  </div>
{/each}

{#if aDesManuelles}<p class="legende"><i></i>Note ajoutée à la main, comptée dans les moyennes. Ouvre la matière pour la supprimer.</p>{/if}

<style>
  .rotation { display: grid; }
  .rotation.tourne { animation: tourner 0.9s linear infinite; }
  @keyframes tourner { to { transform: rotate(360deg); } }
  .periodes { display: flex; gap: 22px; overflow-x: auto; margin-bottom: 8px; }
  .periodes button { flex-shrink: 0; padding: 0; background: none; border-radius: 0; font-size: 16px; font-weight: 500; color: var(--texte-3); }
  .periodes span { line-height: 26px; border-bottom: 3px solid transparent; }
  .periodes .actif { font-weight: 700; color: var(--texte); }
  .periodes .actif span { border-color: var(--orange); }
  .lecture { display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-size: 14px; color: var(--texte-3); }
  .seul { margin-left: auto; }
  .lecture .bouton-icone { width: 48px; height: 48px; margin-right: -14px; color: var(--accent); }
  .chevron { display: inline-grid; flex-shrink: 0; color: var(--texte-3); transition: transform var(--duree) var(--courbe); }
  .chevron.tourne { transform: rotate(180deg); }

  .bilan { overflow: hidden; border-radius: var(--rayon-l); background: var(--surface-3); }
  .principal { padding: 14px 18px 16px; border-radius: var(--rayon-l); background: var(--orange); font-size: 15px; font-weight: 600; line-height: 20px; }
  .principal div { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
  .ecart { padding-bottom: 7px; font-size: min(14px, 3.5vw); white-space: nowrap; line-height: 18px; text-align: right; }
  .valeur { font-size: 18px; font-weight: 500; white-space: nowrap; }
  .valeur strong { margin-right: 5px; font-family: var(--police-titre); font-size: 52px; font-weight: 700; line-height: 54px; letter-spacing: -0.03em; }
  .suite { display: flex; flex-direction: column; gap: 10px; padding: 12px 18px 14px; color: var(--texte-2); }
  .chiffres { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .chiffres > span { display: flex; flex-direction: column; font-size: 14px; line-height: 20px; }
  .chiffres b { font-family: var(--police-titre); font-size: 19px; color: var(--texte); }
  .mini-stats small { font-weight: 500; color: var(--texte-3); }
  .annuel { display: flex; gap: 16px; padding-top: 10px; border-top: 1px solid #d6c7ac; font-size: 15px; line-height: 20px; }
  .annuel span:first-child { flex: 1; }
  .annuel b { color: var(--texte); }

  .resume { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 0 12px; font-size: 14px; color: var(--texte-2); }
  .resume span { display: inline-flex; align-items: center; gap: 6px; }
  .resume i { width: 9px; height: 9px; border-radius: 3px; background: var(--eteint); }
  .resume .ok i { background: var(--succes); }
  .resume .ko i { background: var(--danger); }

  .ue { margin-bottom: 14px; padding: 16px 18px 4px; --statut: var(--texte-2); }
  .ue.ok { --statut: var(--succes); }
  .ue.ko { --statut: var(--danger); }
  .ue header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 10px; }
  .titre-ue { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  h2 { font-size: 18px; font-weight: 600; line-height: 22px; }
  .meta { font-size: 14px; color: var(--texte-3); }
  .note-ue { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
  .note-ue strong { font-family: var(--police-titre); font-size: 24px; font-weight: 700; line-height: 1.1; color: var(--statut); }
  .statut { padding: 0 9px; border-radius: 8px; background: color-mix(in srgb, var(--statut) 13%, var(--surface)); color: var(--statut); font-size: 13px; font-weight: 600; line-height: 24px; white-space: nowrap; }
  .besoin { display: flex; gap: 8px; align-items: flex-start; margin: 0 0 10px; padding: 8px 10px; border-radius: var(--rayon-s); background: var(--surface-2); font-size: 13px; color: var(--texte-2); }
  .besoin b { font-size: 14px; color: var(--texte); }
  .besoin.impossible { background: var(--danger-doux); color: #7a1a14; }

  .matiere { border-top: 1px solid var(--surface-2); }
  .ligne { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 48px; padding: 8px 0; border-radius: 0; background: none; color: inherit; font: inherit; text-align: left; }
  .ligne:active { transform: none; opacity: 0.7; }
  .nom { display: flex; flex: 1; flex-direction: column; min-width: 0; font-size: 16px; font-weight: 600; line-height: 20px; }
  .nom small { font-size: 14px; font-weight: 400; line-height: 18px; color: var(--texte-3); }
  .moyenne-matiere { flex-shrink: 0; min-width: 44px; font-family: var(--police-titre); font-size: 21px; font-weight: 700; text-align: right; }
  .moyenne-matiere.alerte { color: var(--alerte); }
  .moyenne-matiere.danger { color: var(--danger); }

  .notes { display: flex; flex-wrap: wrap; gap: 6px; margin: -2px 0 12px; }
  .note { display: inline-flex; align-items: baseline; gap: 6px; padding: 0 11px; border-radius: 10px; background: var(--surface-2); font-size: 15px; line-height: 30px; }
  .note b { font-weight: 700; }
  .note.alerte { background: var(--alerte-doux); }
  .note.danger { background: var(--danger-doux); }
  .source { align-self: center; font-size: 13px; color: var(--texte-2); }
  .discret { color: var(--texte-2); }
  .note.manuelle { background: var(--accent-doux); }
  .note.manuelle::before, .legende i { content: ''; flex-shrink: 0; align-self: center; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
  .retirer { position: relative; align-self: center; width: 18px; min-width: 0; height: 18px; min-height: 0; margin: 0 -4px 0 2px; padding: 0; border-radius: 50%; background: var(--surface-3); color: var(--texte); }
  .retirer::after { content: ''; position: absolute; inset: -10px; }

  .detail { display: flex; flex-direction: column; gap: 12px; margin-bottom: 12px; padding: 12px; border-radius: var(--rayon-s); background: var(--surface-2); }
  .mini-stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 10px 8px; }
  .mini-stats span { display: flex; flex-direction: column; font-size: 12px; color: var(--texte-3); }
  .mini-stats b { font-size: 16px; color: var(--texte); }
  .ajouter { justify-content: flex-start; gap: 8px; min-height: 40px; padding: 0 12px; border: 1px dashed var(--bordure-forte); background: transparent; color: var(--texte-2); font-size: 14px; font-weight: 600; }
  form { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  form input { width: 100%; min-width: 0; }
  form .large { grid-column: 1 / -1; }
  form .message-erreur { margin: 0; }
  form .bouton-principal { grid-column: span 2; }
  .vide.carte { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .vide.carte p { margin: 0; }
  .legende { display: flex; gap: 8px; align-items: center; margin: 4px 4px 12px; font-size: 12px; color: var(--texte-3); }
</style>

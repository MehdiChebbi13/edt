<script>
  const ICONES = {
    accueil: '<path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4Z"/>',
    couverts: '<path fill="none" d="M5 4v4.5a3 3 0 0 0 6 0V4M8 4v16M18.5 20V4c-2.5 1-4 4-4 9h4"/>',
    calendrier: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
    sablier: '<path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
    cloche: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 8h-17C3.5 16 6 15 6 9Z"/><path d="M10 20.5a2.3 2.3 0 0 0 4 0"/>',
    diplome: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14Z"/><path fill="none" d="M6.5 11.5V16c2.5 2.5 8.5 2.5 11 0v-4.5M21.5 9.5V15"/>',
    reglages: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.7"/><circle cx="8" cy="17" r="2.7"/>',
    gauche: '<path d="m14.5 6-6 6 6 6"/>',
    droite: '<path d="m9.5 6 6 6-6 6"/>',
    bas: '<path d="m6 9.5 6 6 6-6"/>',
    fermer: '<path d="M18 6 6 18M6 6l12 12"/>',
    crayon: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19Z"/><path d="m14 6.5 3.5 3.5"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    lieu: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    horloge: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    personne: '<circle cx="12" cy="7" r="4"/><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>',
    groupe: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    poubelle: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5"/>',
    actualiser: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9"/><path d="M19.5 4.5V9H15"/>',
    valider: '<path d="M20 6 9 17l-5-5"/>',
    attention: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3ZM12 9v4M12 17h.01"/>',
    mallette: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    fleche: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    sortir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    texte: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    cible: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'
  }

  let { nom, taille = 20, epaisseur = 2, fond = 'none' } = $props()
</script>

<svg
  class="icone"
  viewBox="0 0 24 24"
  width={taille}
  height={taille}
  fill={fond}
  stroke="currentColor"
  stroke-width={epaisseur}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>{@html ICONES[nom]}</svg>

<style>
  .icone { flex-shrink: 0; }
</style>

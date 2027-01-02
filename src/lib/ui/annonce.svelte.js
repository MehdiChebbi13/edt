const DUREE_MS = 8000

export const annonce = $state({ texte: '', action: null })

let minuteur

export function annoncer(texte, action = null) {
  clearTimeout(minuteur)
  annonce.texte = texte
  annonce.action = action
  minuteur = setTimeout(() => (annonce.texte = ''), DUREE_MS)
}

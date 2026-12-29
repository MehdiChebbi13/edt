const ENTETES = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin'
}

export function ajouterEntetes(headers) {
  for (const [nom, valeur] of Object.entries(ENTETES)) headers.set(nom, valeur)
}

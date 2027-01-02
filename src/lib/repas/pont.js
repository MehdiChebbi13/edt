import http from 'node:http'

export function demanderPont(socketPath, path, { methode = 'GET', corps, delaiMs = methode === 'GET' ? 6000 : 100000 } = {}) {
  const donnees = corps === undefined ? null : Buffer.from(JSON.stringify(corps))
  return new Promise((resolve, reject) => {
    const requete = http.request({
      socketPath,
      path,
      method: methode,
      agent: false,
      signal: AbortSignal.timeout(delaiMs),
      headers: donnees ? { 'content-type': 'application/json', 'content-length': donnees.length } : {}
    }, reponse => {
      const morceaux = []
      reponse.on('data', m => morceaux.push(m))
      reponse.on('error', reject)
      reponse.on('end', () => resolve({ status: reponse.statusCode, type: reponse.headers['content-type'], corps: Buffer.concat(morceaux) }))
    })
    requete.on('error', reject)
    requete.end(donnees)
  })
}

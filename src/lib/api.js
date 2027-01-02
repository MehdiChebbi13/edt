export async function api(url, { methode = 'GET', corps } = {}) {
  const reponse = await fetch(url, {
    method: methode,
    headers: methode === 'GET' ? {} : { 'content-type': 'application/json' },
    body: corps === undefined ? undefined : JSON.stringify(corps)
  })
  if (reponse.status === 401) {
    location.href = '/login'
    throw new Error('Non authentifié')
  }
  if (!reponse.ok) throw Object.assign(new Error(await reponse.text()), { status: reponse.status })
  return reponse.status === 204 ? null : reponse.json()
}

import { isIPv6 } from 'node:net'

function visiteur(ip) {
  const ipv4 = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1]
  if (ipv4) return ipv4
  if (!isIPv6(ip)) return ip
  const [debut, fin] = ip.split('%')[0].split('::')
  const groupes = debut ? debut.split(':') : []
  const suite = fin ? fin.split(':') : []
  while (groupes.length + suite.length < 8) groupes.push('0')
  return [...groupes, ...suite].slice(0, 4).map(g => parseInt(g, 16).toString(16)).join(':')
}

export function creerLimiteur({ parIp, global, fenetreMs }) {
  let echecs = []

  return {
    estBloque(ip, maintenant) {
      echecs = echecs.filter(e => e.instant > maintenant - fenetreMs)
      const cle = visiteur(ip)
      return echecs.length >= global || echecs.filter(e => e.cle === cle).length >= parIp
    },
    noterEchec(ip, maintenant) {
      echecs.push({ cle: visiteur(ip), instant: maintenant })
    }
  }
}

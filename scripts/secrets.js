import { randomBytes } from 'node:crypto'
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { hacherMotDePasse } from '../src/lib/auth/motdepasse.js'
import { encoderBase32 } from '../src/lib/auth/totp.js'

const LONGUEUR_MIN = 12

function demander(question) {
  process.stderr.write(question)
  const muet = new Writable({ write: (morceau, encodage, suite) => suite() })
  const lecture = createInterface({ input: process.stdin, output: muet, terminal: process.stdin.isTTY === true })
  return new Promise(resolve => {
    let reponse = ''
    lecture.once('line', ligne => {
      reponse = ligne
      lecture.close()
    })
    lecture.once('close', () => {
      process.stderr.write('\n')
      resolve(reponse)
    })
  })
}

const motDePasse = await demander(`Password for the app (${LONGUEUR_MIN} characters or more, hidden while you type): `)
if (motDePasse.length < LONGUEUR_MIN) {
  console.error(`Too short: ${LONGUEUR_MIN} characters or more.`)
  process.exit(1)
}
if (process.stdin.isTTY && (await demander('Type it again: ')) !== motDePasse) {
  console.error('The two passwords are different.')
  process.exit(1)
}

console.log(`MOT_DE_PASSE_HASH=${hacherMotDePasse(motDePasse)}`)
console.log(`TOTP_SECRET=${encoderBase32(randomBytes(20))}`)
console.error('\nPut both lines in .env, and add the TOTP_SECRET value to your authenticator app (time-based, 6 digits).')

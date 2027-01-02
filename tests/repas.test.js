import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decalerJour, differences, finTendance, hauteur, libelleJour, lireSaisie, part, reference, repartition } from '../src/lib/repas/calculs.js'

test('moves a day across months and the clock change', () => {
  assert.equal(decalerJour('2027-01-01', -1), '2026-12-31')
  assert.equal(decalerJour('2027-03-28', 1), '2027-03-29')
  assert.equal(decalerJour('2026-10-25', -1), '2026-10-24')
})

test('names the day', () => {
  assert.equal(libelleJour('2027-01-02', '2027-01-02'), "Aujourd'hui")
  assert.equal(libelleJour('2027-01-01', '2027-01-02'), 'Hier')
  assert.equal(libelleJour('2026-12-28', '2027-01-02'), 'lundi 28 décembre')
})

test('the week shown ends today, or on the day when it is older', () => {
  assert.equal(finTendance('2026-12-27', '2027-01-02'), '2027-01-02')
  assert.equal(finTendance('2026-12-26', '2027-01-02'), '2026-12-26')
})

test('shares stop at a full bar and need a target', () => {
  assert.equal(part(1050, 2100), 0.5)
  assert.equal(part(3000, 2100), 1)
  assert.equal(part(10, null), null)
  assert.equal(part(10, 0), null)
})

test('bars are scaled on the highest of the week and the target', () => {
  assert.equal(hauteur(2100, [{ kcal: 2100 }, { kcal: null }], 2100), 1)
  assert.equal(hauteur(1000, [{ kcal: 4000 }], 2100), 0.25)
  assert.equal(hauteur(null, [{ kcal: 4000 }], 2100), null)
})

test('reads a typed meal', () => {
  const saisie = { name: ' riz ', time: '', kcal: 500, protein_g: 0, carbs_g: 80, fat_g: 10 }
  assert.deepEqual(lireSaisie(saisie), { name: 'riz', time: null, kcal: 500, protein_g: 0, carbs_g: 80, fat_g: 10 })
  for (const faux of [{ kcal: null }, { kcal: undefined }, { fat_g: 1.5 }, { kcal: -1 }, { name: '  ' }])
    assert.throws(() => lireSaisie({ ...saisie, ...faux }))
})

test('only sends what changed', () => {
  const repas = { n: 1, name: 'riz', time: '12:00', kcal: 500, protein_g: 10, carbs_g: 80, fat_g: 10, photo: 'x.jpg' }
  assert.deepEqual(differences(repas, { ...repas }), {})
  assert.deepEqual(differences(repas, { ...repas, kcal: 450, time: null }), { kcal: 450, time: null })
  assert.deepEqual(reference(repas), { name: 'riz', time: '12:00', kcal: 500 })
})

test('splits the calories between the three macros', () => {
  const parts = repartition({ kcal: 1000, protein_g: 50, carbs_g: 100, fat_g: 44.4444 }, 2000)
  assert.deepEqual(parts.map(p => Math.round(p.part * 100)), [10, 20, 20])
  assert.equal(Math.round(repartition({ kcal: 3000, protein_g: 50, carbs_g: 100, fat_g: 40 }, 2000).reduce((s, p) => s + p.part, 0) * 100), 100)
  assert.deepEqual(repartition({ kcal: 500, protein_g: 0, carbs_g: 0, fat_g: 0 }, 2000), [])
  assert.deepEqual(repartition({ kcal: 500, protein_g: 10, carbs_g: 0, fat_g: 0 }, null), [])
})

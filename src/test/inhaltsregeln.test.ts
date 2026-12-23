import { describe, expect, it } from 'vitest'
// @ts-expect-error reines JS-Modul ohne Typen
import { abrufdaten, datumsAbweichung, doppelteBegriffe, hatDatenstand, nenntQuelle, quellenAbschnitt, sameAsAbweichung } from '../../scripts/lib/inhaltsregeln.mjs'

const seite = (meta: string, schema: unknown) => `<meta name="dcterms.modified" content="${meta}" /><script type="application/ld+json">${JSON.stringify(schema)}</script>`

describe('Inhaltsregeln', () => {
  it('liest Abrufdaten in beiden Schreibweisen', () => {
    expect(abrufdaten('Abgerufen am 14. September 2026; abgerufen über die öffentliche Schnittstelle am 2.3.2026.')).toEqual(['2026-09-14', '2026-03-02'])
    expect(abrufdaten('abgerufen am 18. und 20. Dezember 2026; Abgerufen am 20. bis 22. Oktober 2026')).toEqual(['2026-12-20', '2026-10-22'])
    expect(abrufdaten('Stand September 2026')).toEqual([])
    expect(hatDatenstand('Tabelle 61111-0001, Stand 21.09.2026')).toBe(true)
    expect(hatDatenstand('Fachpresse, Stand September 2026')).toBe(false)
  })
  it('nimmt nur den Quellenabschnitt', () => {
    expect(quellenAbschnitt('Text\n## Quelle und Methode\nA\n### Unterpunkt\nB\n## Mehr\nC')).toBe('A\n### Unterpunkt\nB\n')
  })
  it('erkennt Quellen im ersten Absatz', () => {
    expect(nenntQuelle('Laut Bundestierärztekammer gab es 129 Kliniken.')).toBe(true)
    expect(nenntQuelle('So steht es in „Der Deutsche Heimtiermarkt“.')).toBe(true)
    expect(nenntQuelle('Ende 2025 gab es 129 Kliniken.')).toBe(false)
  })
  it('findet doppelte Hauptsuchbegriffe unabhängig von der Wortfolge', () => {
    const a = [{ slug: 'a', suchbegriffe: 'Tierarzt Gehalt, x' }, { slug: 'b', suchbegriffe: 'gehalt tierarzt' }, { slug: 'c', suchbegriffe: 'tfa gehalt' }]
    expect(doppelteBegriffe(a)).toEqual([{ begriff: 'gehalt tierarzt', slugs: ['a', 'b'] }])
  })
  it('meldet abweichende Daten zwischen Meta-Tag und Schema', () => {
    expect(datumsAbweichung(seite('2026-12-23', { dateModified: '2026-11-09' }))).toEqual({ meta: '2026-12-23', andere: ['2026-11-09'] })
    expect(datumsAbweichung(seite('2026-12-23', { dateModified: '2026-12-23' }))).toBeNull()
  })
  it('meldet eine abweichende Profil-Liste, aber keine andere Firma', () => {
    const autor = { name: 'Erika Muster', sameAs: ['https://a.de', 'https://b.de'] }
    const schema = (sameAs: string[]) => ({ author: { '@type': 'Person', name: 'Erika Muster', sameAs, worksFor: { '@type': 'Organization', sameAs: ['https://firma.de'] } } })
    expect(sameAsAbweichung(seite('2026-12-23', schema(['https://b.de', 'https://a.de'])), autor)).toEqual([])
    expect(sameAsAbweichung(seite('2026-12-23', schema(['https://a.de'])), autor)).toHaveLength(1)
  })
})

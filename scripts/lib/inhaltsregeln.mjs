/*
 * Regeln der Inhaltsprüfung (scripts/check-content.mjs) als reine Funktionen, damit sie testbar sind
 * (src/test/inhaltsregeln.test.ts). Jede Regel stammt aus einem Befund des SEO-Audits vom 23.12.2026.
 */
const MONATE = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember']

/** Abschnitt „Quelle und Methode“ (oder „Quellen …“) bis zur nächsten Überschrift gleicher Ebene. */
export const quellenAbschnitt = (text) => (text.split(/^## Quelle[^\n]*\n/m)[1] ?? '').split(/^## /m)[0]

/** Alle Abrufdaten als ISO-Datum: „abgerufen [über …] am 14. September 2026“ oder „am 14.09.2026“. Bei „am 18. und 20. Dezember“ zählt der letzte Tag. */
export function abrufdaten(text) {
  const daten = []
  for (const [, tag, monat, zahl, jahr] of text.matchAll(/abgerufen[^.;\n]{0,80}?\bam\s+(?:\d{1,2}\.\s*(?:und|bis)\s+)?(\d{1,2})\.\s*(?:([A-Za-zä]+)|(\d{1,2})\.)\s*(\d{4})/gi)) {
    const m = zahl ? Number(zahl) : MONATE.indexOf(monat.toLowerCase()) + 1
    if (m >= 1 && m <= 12) daten.push(`${jahr}-${String(m).padStart(2, '0')}-${tag.padStart(2, '0')}`)
  }
  return daten
}

/** Tagesgenauer Datenstand („Stand 21.09.2026“, „Stand 17. September 2026“): schwächer als ein Abrufdatum. */
export const hatDatenstand = (text) => /\bStand\s+\d{1,2}\.\s*(?:\d{1,2}\.|[A-Za-zä]+)\s*\d{4}/.test(text)

/** Nennt der erste Absatz erkennbar, woher die Zahl stammt? Heuristik, deshalb nur ein Hinweis. */
export const nenntQuelle = (absatz) =>
  /\b(laut|nach (?:der|dem|den|Angaben)|zufolge|so steht es|so beschreiben|Quelle ist|stammen vo[nm]|zeigen die|meldet|zählte?n?|nennt|zeigt|Statistik|Umfrage|Studie|Erhebung|Befragung|Leitlinie|Impfleitlinie|Gebührenordnung|Zuchtbuch|Atlas|Bundesamt|Verband)\b/i.test(absatz) || /\((?:[^)]*\b)?[A-ZÄÖÜ]{3,}\b[^)]*\)/.test(absatz)

/** Hauptsuchbegriff = erster Eintrag; Reihenfolge der Wörter und Groß-/Kleinschreibung zählen nicht. */
export const hauptbegriff = (suchbegriffe = '') => suchbegriffe.replace(/^\[|\]$/g, '').split(',')[0].trim().toLowerCase().split(/\s+/).filter(Boolean).sort().join(' ')

/** Gruppen von Artikeln mit demselben Hauptsuchbegriff. */
export function doppelteBegriffe(artikel) {
  const gruppen = new Map()
  for (const a of artikel) {
    const b = hauptbegriff(a.suchbegriffe)
    if (b) gruppen.set(b, [...(gruppen.get(b) ?? []), a.slug])
  }
  return [...gruppen].filter(([, slugs]) => slugs.length > 1).map(([begriff, slugs]) => ({ begriff, slugs }))
}

/** Alle JSON-LD-Knoten einer HTML-Seite, verschachtelte eingeschlossen. */
export function schemaKnoten(html) {
  const knoten = []
  const sammle = (x) => {
    if (Array.isArray(x)) x.forEach(sammle)
    else if (x && typeof x === 'object') { knoten.push(x); Object.values(x).forEach(sammle) }
  }
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) sammle(JSON.parse(json))
  return knoten
}

/** Weicht dateModified im Schema vom Meta-Tag dcterms.modified ab? Liefert die abweichenden Werte. */
export function datumsAbweichung(html) {
  const meta = html.match(/<meta name="dcterms\.modified" content="([^"]+)"/)?.[1]
  if (!meta) return null
  const andere = [...new Set(schemaKnoten(html).map((k) => k.dateModified).filter((d) => d && d.slice(0, 10) !== meta.slice(0, 10)))]
  return andere.length ? { meta, andere } : null
}

/** Personenknoten des Autors, deren sameAs-Liste nicht der des Profils entspricht (Reihenfolge egal). */
export function sameAsAbweichung(html, autor) {
  const soll = [...autor.sameAs].sort().join(' ')
  return schemaKnoten(html).filter((k) => k['@type'] === 'Person' && k.name === autor.name && k.sameAs)
    .map((k) => [k.sameAs].flat().sort().join(' ')).filter((ist) => ist !== soll)
}

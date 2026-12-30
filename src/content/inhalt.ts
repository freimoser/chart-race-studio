/**
 * Inhaltsverzeichnis der Artikelseiten: auf dem Telefon eine zugeklappte Zeile, ab 75rem offen links neben dem Text
 * (src/article.css, geöffnet von src/article.ts). Eine Quelle für die erzeugten Artikel (scripts/build-artikel.mjs) und
 * die handgeschriebenen Seiten (vite.config.ts). Ohne „@“-Pfade, weil beide die Datei direkt laden.
 */
export interface Abschnitt { id: string; titel: string }

/** Ab so vielen Zwischenüberschriften lohnt ein Verzeichnis. */
export const MINDESTENS = 4

/** Anker aus einer Überschrift, eindeutig gegenüber `vergeben`. */
export function ankerAus(titel: string, vergeben: Iterable<string>): string {
  const belegt = new Set(vergeben)
  const basis = titel.toLowerCase().replace(/&[a-z]+;/g, ' ').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'abschnitt'
  let id = basis
  for (let n = 2; belegt.has(id); n++) id = `${basis}-${n}`
  return id
}

/** `titel` ist fertiges HTML (schon maskiert). */
export function inhaltsverzeichnis(abschnitte: Abschnitt[]): string {
  if (abschnitte.length < MINDESTENS) return ''
  return `<details class="inhalt">
          <summary>Inhalt</summary>
          <ol>${abschnitte.map((x) => `<li><a href="#${x.id}">${x.titel}</a></li>`).join('')}</ol>
        </details>`
}

/** Setzt Anker und Verzeichnis in eine fertige Seite: hinter die erste Meta-Zeile im <article>. Seiten, die schon eins haben, bleiben gleich. */
export function ergaenzeInhalt(html: string): string {
  const von = html.indexOf('<article')
  const bis = html.indexOf('</article>')
  if (von < 0 || bis < 0 || html.includes('class="inhalt"')) return html
  let artikel = html.slice(von, bis)
  const vergeben = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
  const abschnitte: Abschnitt[] = []
  artikel = artikel.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (ganz, attribute: string, innen: string) => {
    const titel = innen.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    const vorhanden = attribute.match(/\sid="([^"]+)"/)?.[1]
    const id = vorhanden ?? ankerAus(titel, vergeben)
    vergeben.add(id)
    abschnitte.push({ id, titel })
    return vorhanden ? ganz : `<h2 id="${id}"${attribute}>${innen}</h2>`
  })
  const verzeichnis = inhaltsverzeichnis(abschnitte)
  const h1 = artikel.indexOf('</h1>')
  const meta = artikel.indexOf('<p class="meta"', h1)
  const ersteH2 = artikel.indexOf('<h2')
  if (!verzeichnis || h1 < 0) return html
  // Ohne Meta-Zeile vor dem ersten Abschnitt steht das Verzeichnis direkt davor.
  const stelle = meta >= 0 && meta < ersteH2 ? artikel.indexOf('</p>', meta) + 4 : ersteH2
  artikel = `${artikel.slice(0, stelle)}\n        ${verzeichnis}\n        ${artikel.slice(stelle)}`
  return html.slice(0, von) + artikel + html.slice(bis)
}

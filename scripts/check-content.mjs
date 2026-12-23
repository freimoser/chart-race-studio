/*
 * Inhaltsprüfung: findet dünne, doppelte und unverlinkte Inhalte.
 * Aufruf: npm run check:content
 *
 * Geprüft werden die Redaktionsplan-Einträge, die Beispiel-Datensätze und die Artikelseiten.
 * Es geht nicht um Wortzahl um ihrer selbst willen, sondern um drei konkrete Mängel:
 * zu wenig Substanz (Kennzahlen, Datenkunde), Waisen ohne eingehende Verlinkung, und
 * ungeprüfte Textbausteine (Platzhalter, Dubletten).
 */
import fs from 'node:fs'
import { sitePfad, PROFIL } from './lib/site.mjs'
import { abrufdaten, datumsAbweichung, doppelteBegriffe, hatDatenstand, nenntQuelle, quellenAbschnitt, sameAsAbweichung } from './lib/inhaltsregeln.mjs'

const lies = (f) => fs.readFileSync(f, 'utf8')
const befunde = []
const melde = (schwere, bereich, text) => befunde.push({ schwere, bereich, text })

// ---------- Redaktionsplan ----------
const rm = lies(sitePfad('content/roadmap.ts'))
const bloecke = rm.split('  {\n    nr: ').slice(1)
const posts = bloecke.map((b) => {
  const g = (re) => (b.match(re) ?? [])[1]
  const figs = g(/figures: \[(.*?)\],\n/s)
  return {
    nr: Number(b.split(',')[0]),
    title: g(/title: '(.*?)',\n/),
    hook: g(/hook: '(.*?)',\n/s) ?? '',
    figures: figs ? (figs.match(/'[^']*'/g) ?? []).length : 0,
    refs: (g(/refs: \[(.*?)\]/) ?? '').split(',').map((x) => Number(x.trim())).filter(Boolean),
    dataStatus: g(/dataStatus: '(.*?)'/),
    dataNote: g(/dataNote: '(.*?)',\n/s),
    sampleId: g(/sampleId: '(.*?)'/),
  }
})
const eingehend = new Map(posts.map((p) => [p.nr, 0]))
for (const p of posts) for (const r of p.refs) eingehend.set(r, (eingehend.get(r) ?? 0) + 1)

for (const p of posts) {
  if (p.figures < 3) melde('mangel', `Post ${p.nr}`, `nur ${p.figures} Kennzahlen – zu dünn für einen eigenen Beitrag`)
  if (p.hook.length < 60) melde('mangel', `Post ${p.nr}`, `Aufhänger mit ${p.hook.length} Zeichen zu knapp`)
  if (p.dataStatus !== 'belegt' && !p.dataNote) melde('mangel', `Post ${p.nr}`, `Datenlage „${p.dataStatus}“, aber keine Notiz, was fehlt`)
  if (p.refs.length === 0 && eingehend.get(p.nr) === 0 && p.nr !== 1) melde('hinweis', `Post ${p.nr}`, 'weder Verweis auf noch von anderen Posts – hängt in der Reihe frei')
  if (eingehend.get(p.nr) === 0 && p.nr < 29) melde('hinweis', `Post ${p.nr}`, 'kein anderer Post verweist hierher')
  if (!p.sampleId && p.dataStatus === 'belegt' && !p.dataNote) melde('hinweis', `Post ${p.nr}`, 'als belegt markiert, aber weder Datensatz noch Notiz')
}
// Dubletten in den Aufhängern
for (let i = 0; i < posts.length; i++) {
  for (let j = i + 1; j < posts.length; j++) {
    const a = posts[i].hook.slice(0, 60), b = posts[j].hook.slice(0, 60)
    if (a && a === b) melde('mangel', `Post ${posts[i].nr}/${posts[j].nr}`, 'gleicher Aufhänger')
  }
}

// ---------- Datensätze ----------
const sm = lies(sitePfad('samples/index.ts'))
for (const b of sm.split('    id: ').slice(1)) {
  const id = (b.match(/^'(.*?)'/) ?? [])[1]
  // Einfache und doppelte Anführungszeichen: neuere Datensätze stehen in '…', ältere in "…"
  const desc = (b.match(/description: (["'])(.*?)\1,\n/s) ?? [])[2] ?? ''
  const info = (b.match(/dataInfo: \[(.*?)\n    \],/s) ?? [])[1] ?? ''
  const absaetze = (info.match(/^\s*["']/gm) ?? []).length
  const src = /source: '/.test(b), url = /sourceUrl: '/.test(b)
  if (desc.length < 40) melde('mangel', `Datensatz ${id}`, `Kachel-Text mit ${desc.length} Zeichen zu kurz`)
  if (desc.length > 170) melde('hinweis', `Datensatz ${id}`, `Kachel-Text mit ${desc.length} Zeichen zu lang – gehört in die Dateninfo`)
  if (absaetze < 3) melde('mangel', `Datensatz ${id}`, `nur ${absaetze} Absätze Datenkunde`)
  if (!src) melde('mangel', `Datensatz ${id}`, 'keine Quellenangabe')
  if (!url) melde('hinweis', `Datensatz ${id}`, 'keine Quellen-URL')
}

// ---------- Vorschaubilder ----------
// Jeder Live-Artikel braucht sein eigenes Vorschaubild (scripts/og-bilder.mjs). Fehlt es, zeigen LinkedIn und
// Google die Standardkarte, und das Article-Schema hat kein Bild. Am 09.11.2026 fehlten fünf, darunter Hundesteuer.
const INDEX_DATEI = sitePfad('content/artikel-index.json')
if (fs.existsSync(INDEX_DATEI)) {
  for (const a of JSON.parse(lies(INDEX_DATEI)).filter((x) => x.live)) {
    if (!fs.existsSync(sitePfad(`public/beitrag/og/${a.slug}.png`))) melde('mangel', `Artikel ${a.slug}`, `kein Vorschaubild – SITE=… node scripts/og-bilder.mjs ${a.slug}`)
  }
}

// ---------- Standbilder der Grafiken ----------
// Jede eingebettete Grafik trägt ein Standbild (scripts/grafik-standbilder.mjs), sonst sehen Crawler ohne JavaScript
// nur einen leeren Rahmen. Geprüft an den gebauten Seiten.
for (const ordner of ['beitrag', 'artikel']) {
  for (const f of fs.existsSync(ordner) ? fs.readdirSync(ordner).filter((x) => x.endsWith('.html')) : []) {
    for (const [rahmen] of lies(`${ordner}/${f}`).matchAll(/<div class="grafik-rahmen">[\s\S]*?<\/div>/g)) {
      if (!/class="standbild/.test(rahmen)) melde('hinweis', `${ordner}/${f}`, `Grafik ohne Standbild (${rahmen.match(/d=([a-z0-9-]+)/)?.[1]}) – node scripts/grafik-standbilder.mjs`)
    }
  }
}

// ---------- Artikel ----------
for (const f of fs.existsSync('artikel') ? fs.readdirSync('artikel').filter((x) => x.endsWith('.html')) : []) {
  const h = lies(`artikel/${f}`)
  const text = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ')
  const woerter = text.split(/\s+/).filter(Boolean).length
  const intern = (h.match(/href="\.\.?\//g) ?? []).length
  if (woerter < 600) melde('mangel', `Artikel ${f}`, `nur ${woerter} Wörter – zu dünn, um in Suchergebnissen zu bestehen`)
  if (!/<meta name="description"/.test(h)) melde('mangel', `Artikel ${f}`, 'keine Meta-Description')
  if (!/application\/ld\+json/.test(h)) melde('hinweis', `Artikel ${f}`, 'keine strukturierten Daten')
  if (intern < 3) melde('hinweis', `Artikel ${f}`, `nur ${intern} interne Links`)
}

// ---------- Artikelentwürfe zur Post-Reihe ----------
// Nicht die gebauten Seiten, sondern die Quellen: Die meisten Entwürfe sind noch nicht online,
// sollen aber schon jetzt die Regeln aus sites/<seite>/content/artikel/README.md einhalten.
const AD = sitePfad('content/artikel')
const entwuerfe = fs.existsSync(AD) ? fs.readdirSync(AD).filter((x) => /^\d{2,}-.*\.md$/.test(x)) : []
// Anleitungen: eigene Pflichtabschnitte, kein Post
for (const f of fs.existsSync(AD) ? fs.readdirSync(AD).filter((x) => /^anleitung-.*\.md$/.test(x)) : []) {
  const roh = lies(`${AD}/${f}`)
  const text = roh.replace(/^---[\s\S]*?\n---\n/, '')
  const beschreibung = (roh.match(/^beschreibung: (.*)$/m) ?? [])[1] ?? ''
  if (!/^art: anleitung$/m.test(roh)) melde('mangel', `Anleitung ${f}`, 'Kopf braucht „art: anleitung“')
  if (beschreibung.length > 155) melde('mangel', `Anleitung ${f}`, `Beschreibung mit ${beschreibung.length} Zeichen über 155`)
  for (const pflicht of ['## Das Wichtigste in Kürze', '## Schritt für Schritt', '## Häufige Fragen']) {
    if (!text.includes(pflicht)) melde('mangel', `Anleitung ${f}`, `Abschnitt „${pflicht.slice(3)}“ fehlt`)
  }
  for (const [, bild] of text.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
    if (!fs.existsSync(sitePfad(`public/beitrag/${bild}`))) melde('mangel', `Anleitung ${f}`, `Bild ${bild} fehlt – node scripts/screenshots-anleitung.mjs`)
  }
}
const mitArtikel = new Set()
for (const f of entwuerfe) {
  const roh = lies(`${AD}/${f}`)
  const kopf = Object.fromEntries([...(roh.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '').matchAll(/^(\w+):\s*(.*)$/gm)].map((m) => [m[1], m[2].trim()]))
  const text = roh.replace(/^---[\s\S]*?\n---\n/, '')
  const nr = Number(kopf.post)
  mitArtikel.add(nr)
  const wo = `Artikel ${f}`
  if (!f.startsWith(String(nr).padStart(2, '0') + '-')) melde('mangel', wo, `Dateiname passt nicht zu post: ${kopf.post}`)
  if ((kopf.beschreibung ?? '').length > 155) melde('mangel', wo, `Beschreibung mit ${kopf.beschreibung.length} Zeichen über 155 – Google schneidet ab`)
  if ([...(kopf.titel ?? '')].length > 60) melde('mangel', wo, `Titel mit ${[...kopf.titel].length} Zeichen über 60 – Google kürzt bei rund 60`)
  const erster = text.trim().split(/\n{2,}/)[0] ?? ''
  if (!/\d/.test(erster)) melde('mangel', wo, 'erster Absatz ohne Zahl – er soll die Frage beantworten')
  for (const pflicht of ['## Das Wichtigste in Kürze', '## Was die Zahl nicht sagt', '## Quelle und Methode']) {
    if (!text.includes(pflicht)) melde('mangel', wo, `Abschnitt „${pflicht.slice(3)}“ fehlt`)
  }
  const woerter = text.replace(/[|#*>-]/g, ' ').split(/\s+/).filter(Boolean).length
  if (woerter < 400) melde('mangel', wo, `nur ${woerter} Wörter`)
  if (kopf.bereit === 'ja' && /\*\*Offen:\*\*/.test(text)) melde('mangel', wo, 'als bereit markiert, enthält aber noch „Offen:“')
  if (/\b(TODO|TBD|FIXME|Lorem ipsum)\b/.test(text)) melde('mangel', wo, 'Platzhalter im Text')
}
for (const p of posts) {
  if (!mitArtikel.has(p.nr)) melde('hinweis', `Post ${p.nr}`, 'noch kein Artikelentwurf')
}

// ---------- Veröffentlichte Artikel: Belege, Daten, Suchbegriffe ----------
// Regeln aus dem SEO-Audit vom 23.12.2026 (scripts/lib/inhaltsregeln.mjs). Nur was live ist, Entwürfe dürfen offen sein.
const liveSlugs = new Set(fs.existsSync(INDEX_DATEI) ? JSON.parse(lies(INDEX_DATEI)).filter((x) => x.live).map((x) => x.slug) : [])
const liveArtikel = []
for (const f of fs.existsSync(AD) ? fs.readdirSync(AD).filter((x) => x.endsWith('.md') && x !== 'README.md') : []) {
  const roh = lies(`${AD}/${f}`)
  const kopf = Object.fromEntries([...(roh.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '').matchAll(/^(\w+):\s*(.*)$/gm)].map((m) => [m[1], m[2].trim()]))
  if (!liveSlugs.has(kopf.slug)) continue
  liveArtikel.push(kopf)
  if (kopf.art === 'anleitung') continue // Anleitungen zitieren keine Quellen
  const text = roh.replace(/^---[\s\S]*?\n---\n/, '')
  const wo = `Artikel ${f}`
  const quellen = quellenAbschnitt(text)
  const abrufe = abrufdaten(quellen).sort()
  if (!abrufe.length && hatDatenstand(quellen)) melde('hinweis', wo, 'Quellen mit Datenstand, aber ohne Abrufdatum – beim nächsten Abruf ergänzen')
  else if (!abrufe.length) melde('mangel', wo, 'Abschnitt „Quelle und Methode“ ohne Abrufdatum („abgerufen am 14. September 2026“)')
  else if (kopf.stand && kopf.stand < abrufe.at(-1)) melde('mangel', wo, `Stand ${kopf.stand} liegt vor dem letzten Abruf ${abrufe.at(-1)}`)
  if (!nenntQuelle(text.trim().split(/\n{2,}/)[0] ?? '')) melde('hinweis', wo, 'erster Absatz nennt keine Quelle')
}
for (const d of doppelteBegriffe(liveArtikel)) melde('mangel', `Artikel ${d.slugs.join(' / ')}`, `gleicher Hauptsuchbegriff „${d.begriff}“ – die Seiten konkurrieren miteinander`)

// ---------- Handgeschriebene Seiten: Daten und Autor im Schema ----------
for (const ordner of ['seiten', 'seiten/artikel']) {
  const pfad = sitePfad(ordner)
  for (const f of fs.existsSync(pfad) ? fs.readdirSync(pfad).filter((x) => x.endsWith('.html')) : []) {
    const h = lies(`${pfad}/${f}`)
    const d = datumsAbweichung(h)
    if (d) melde('mangel', `${ordner}/${f}`, `dateModified ${d.andere.join(', ')} im Schema, dcterms.modified ${d.meta} im Kopf`)
    if (sameAsAbweichung(h, PROFIL.autor).length) melde('mangel', `${ordner}/${f}`, 'sameAs des Autors weicht vom Profil ab (profil.ts, autor.sameAs)')
  }
}

// ---------- Platzhalter ----------
for (const f of [sitePfad('content/roadmap.ts'), sitePfad('samples/index.ts'), sitePfad('profil.ts'), 'src/content/site.ts']) {
  for (const [i, z] of lies(f).split('\n').entries()) {
    if (/\b(TODO|TBD|FIXME|Lorem ipsum|Platzhalter)\b/.test(z)) melde('hinweis', `${f}:${i + 1}`, 'Platzhalter im Text')
  }
}

const zeige = (titel, art) => {
  const l = befunde.filter((b) => b.schwere === art)
  console.log(`\n${titel} (${l.length})`)
  for (const b of l) console.log(`  - ${b.bereich}: ${b.text}`)
}
zeige('MÄNGEL', 'mangel')
zeige('Hinweise', 'hinweis')
const m = befunde.filter((b) => b.schwere === 'mangel').length
console.log(m ? `\n${m} Mängel zu beheben.` : '\nKeine Mängel.')
process.exit(m ? 1 : 0)

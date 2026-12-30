/*
 * Baut aus den Entwürfen in sites/<seite>/content/artikel/*.md die Artikelseiten zur Post-Reihe (SITE=… wählt die Seite).
 *
 *   node scripts/build-artikel.mjs              Live-Seiten nach beitrag/ (läuft im Build)
 *   node scripts/build-artikel.mjs --entwuerfe  zusätzlich ALLE Entwürfe nach beitrag/entwurf/,
 *                                               mit noindex, zum Gegenlesen unter `npm run dev`
 *
 * Eine Seite geht nur online, wenn alle drei Bedingungen erfüllt sind:
 *   1. freigabe.json: artikelLive ist true
 *   2. der zugehörige Post steht im Redaktionsplan auf „veroeffentlicht“
 *   3. der Entwurf trägt `bereit: ja`
 * Fehlt eine davon, entsteht keine Datei – nicht versteckt, sondern gar nicht gebaut.
 *
 * Beide Ausgabeordner sind erzeugt und stehen in .gitignore. Die Übersicht
 * sites/<seite>/content/artikel-index.json wird dagegen eingecheckt, weil Oberfläche und Vite-Konfiguration
 * sie importieren.
 *
 * Format der Entwürfe: siehe sites/tiermedizin/content/artikel/README.md.
 */
import fs from 'node:fs'
import path from 'node:path'
import { PROFIL, sitePfad, ladeSeitenModul } from './lib/site.mjs'

const { ARCS, POSTS, visiteVon } = await ladeSeitenModul('content/roadmap.ts')
const DATEN = await ladeSeitenModul('samples/data.ts')

const QUELLE = sitePfad('content/artikel')
const ZIEL = 'beitrag'
const ENTWURF = path.join(ZIEL, 'entwurf')
const mitEntwuerfen = process.argv.includes('--entwuerfe')

const FREIGABE = JSON.parse(fs.readFileSync(sitePfad('content/freigabe.json'), 'utf8'))
const L = JSON.parse(fs.readFileSync(sitePfad('content/legal.json'), 'utf8'))
const BASIS = (process.env.VITE_SITE_URL ?? '').replace(/\/$/, '')
// Autor: eine Person mit eigener Seite und Profil, damit Suchmaschinen sie zuordnen können (E-E-A-T).
// @id wie auf „Über das Projekt“: Antwortmaschinen führen Autor, Herausgeber und Profilseite so als eine Person zusammen.
const AUTOR_ID = `${BASIS || ''}/ueber-das-projekt.html#${L.operator.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
// Die vollständige Person (Beschreibung, Fachgebiete, Beruf) steht einmal auf ueber-das-projekt.html; Artikel,
// Datensätze und Katalog verweisen per @id darauf, statt sie jedes Mal auszuschreiben (SEO-Audit 25.11.2026).
const AUTOR = { '@type': 'Person', '@id': AUTOR_ID, name: L.operator, url: `${BASIS || ''}/ueber-das-projekt.html`, sameAs: PROFIL.autor.sameAs }
const PUBLIC = sitePfad('public')
const DATEN_ZIEL = path.join(PUBLIC, 'daten')

// Metadaten der Beispiel-Datensätze. sites/<seite>/samples/index.ts ist über den Pfad-Alias @/ nicht direkt
// aus Node importierbar; die wenigen Felder, die hier gebraucht werden, stehen dort je Datensatz
// in einer eigenen Zeile und lassen sich verlässlich auslesen.
const DATENSAETZE = Object.fromEntries(fs.readFileSync(sitePfad('samples/index.ts'), 'utf8').split('    id: ').slice(1).map((b) => {
  const g = (re) => (b.match(re) ?? [])[1]
  const id = g(/^'(.*?)'/)
  const quelle = DATEN[g(/headers: (\w+)\.headers/)]
  return [id, { id, titel: g(/title: '(.*?)',\n/), untertitel: g(/subtitle: '(.*?)',\n/), quelle: g(/source: '(.*?)',\n/), quelleUrl: g(/sourceUrl: '(.*?)'/), einheit: g(/unit: '(.*?)'/), kachel: g(/description: ['"](.*?)['"],\n/), daten: quelle }]
}))

// Ein Post gilt ab „naechster“ als freigabefähig: Der Artikel muss online sein, wenn der
// LinkedIn-Beitrag erscheint, sonst läuft der Link im ersten Kommentar ins Leere.
const FREIGABEFAEHIG = new Set(['veroeffentlicht', 'naechster'])

// Beiträge, deren Grafik nur ein Beispiel für das Studio ist (Exkurs, Anleitung), nicht eine Auswertung der Seite.
const istBeispiel = (a) => a.art === 'exkurs' || a.art === 'anleitung'
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const datumDe = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })

// ---------- Entwürfe lesen ----------
function lesen(datei) {
  const roh = fs.readFileSync(path.join(QUELLE, datei), 'utf8')
  const m = roh.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) throw new Error(`${datei}: Kopfbereich zwischen --- fehlt`)
  const kopf = {}
  for (const zeile of m[1].split('\n')) {
    const k = zeile.match(/^(\w+):\s*(.*)$/)
    if (k) kopf[k[1]] = k[2].trim()
  }
  // Anleitungen gehören zu keinem Post: Sie erklären das Werkzeug und sind jederzeit gültig.
  // Exkurse (etwa das Oktoberfest als Beispiel für ein neues Diagramm) gehören ebenfalls zu keinem Post.
  const anleitung = kopf.art === 'anleitung' || kopf.art === 'exkurs' || kopf.art === 'auswertung'
  for (const pflicht of [...(anleitung ? [] : ['post']), 'slug', 'titel', 'beschreibung', 'frage', 'stand', 'bereit']) {
    if (!kopf[pflicht]) throw new Error(`${datei}: Feld „${pflicht}“ fehlt`)
  }
  if (!/^[a-z0-9-]+$/.test(kopf.slug)) throw new Error(`${datei}: slug nur aus a–z, 0–9 und Bindestrich`)
  return { datei, ...kopf, anleitung, post: anleitung ? undefined : Number(kopf.post), bereit: kopf.bereit === 'ja', text: m[2].trim() }
}

// ---------- Kleines Markdown ----------
// Bewusst minimal und ohne Abhängigkeit: Absätze, ## und ###, Listen, Tabellen, Zitate,
// **fett**, *kursiv* und [Links](url). Mehr brauchen diese Artikel nicht, und jedes weitere
// Konstrukt wäre eine Stelle, an der ein Entwurf anders aussieht als gedacht.
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
      const extern = /^https?:/.test(u)
      return `<a href="${u}"${extern ? ' rel="noopener"' : ''}>${t}</a>`
    })
}

function markdown(text) {
  // Codeblöcke (```) zuerst herausnehmen: Sie dürfen Leerzeilen enthalten, an denen sonst Absätze getrennt würden.
  const codes = []
  text = text.replace(/^```(\w*)\n([\s\S]*?)\n```$/gm, (_, sprache, code) => `\u0000CODE${codes.push({ sprache, code }) - 1}\u0000`)
  const bloecke = text.split(/\n{2,}/)
  const html = []
  const faq = []
  let inFaq = false
  // Anker je Zwischenüberschrift: für das Inhaltsverzeichnis und für Links auf einen Abschnitt.
  const abschnitte = []
  const anker = (titel) => {
    const roh = titel.replace(/\*\*|\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    const basis = roh.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'abschnitt'
    let id = basis
    for (let n = 2; abschnitte.some((x) => x.id === id); n++) id = `${basis}-${n}`
    abschnitte.push({ id, titel: roh })
    return id
  }
  for (let i = 0; i < bloecke.length; i++) {
    const b = bloecke[i].trim()
    if (!b) continue
    // Das Nullzeichen markiert Platzhalter für Code und Grafiken; im Markdown kommt es nicht vor.
    // eslint-disable-next-line no-control-regex
    const code = b.match(/^\u0000CODE(\d+)\u0000$/)
    if (code) {
      const { sprache, code: inhalt } = codes[Number(code[1])]
      html.push(`<pre${sprache ? ` data-sprache="${esc(sprache)}"` : ''}><code>${esc(inhalt)}</code></pre>`)
      continue
    }
    // Weitere Grafik mitten im Text: eine Zeile „::grafik <Datensatz> [Diagrammart]“. Hier nur ein
    // Platzhalter; seite() setzt die Grafik ein, weil erst dort Pfadtiefe, CSV und Freigabe bekannt sind.
    const weitere = b.match(/^::grafik ([a-z0-9-]+)(?: (bar|line|map|combo))?$/)
    if (weitere) { html.push(`\u0000GRAFIK ${weitere[1]} ${weitere[2] ?? ''}\u0000`); continue }
    const zeilen = b.split('\n')
    const bild = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/)
    if (bild) {
      // Bilder liegen unter sites/<seite>/public/beitrag/…; Breite und Höhe aus dem PNG-Kopf, damit die Seite
      // beim Laden nicht springt.
      const [, alt, src] = bild
      let masse = ''
      try {
        // WebP wird ausgeliefert (kleiner), die Maße stehen im PNG daneben, das der Screenshot-Lauf erzeugt.
        const kopfBytes = fs.readFileSync(path.join(PUBLIC, ZIEL, src.replace(/\.webp$/, '.png'))).subarray(16, 24)
        if (!fs.existsSync(path.join(PUBLIC, ZIEL, src))) throw new Error('fehlt')
        masse = ` width="${kopfBytes.readUInt32BE(0) / 2}" height="${kopfBytes.readUInt32BE(4) / 2}"`
      } catch { throw new Error(`Bild ${src} fehlt unter ${PUBLIC}/${ZIEL}/`) }
      html.push(`<figure><img src="${src}" alt="${esc(alt)}"${masse} loading="lazy" /><figcaption>${inline(alt)}</figcaption></figure>`)
      continue
    }
    if (b.startsWith('## ')) {
      const t = b.slice(3).trim()
      inFaq = /^häufige fragen/i.test(t)
      html.push(`<h2 id="${anker(t)}">${inline(t)}</h2>`)
    } else if (b.startsWith('### ')) {
      const t = b.slice(4).trim()
      html.push(`<h3>${inline(t)}</h3>`)
      // Die Antwort ist der nächste Block. Sie geht als FAQPage in die strukturierten Daten.
      if (inFaq && bloecke[i + 1]) faq.push({ frage: t, antwort: bloecke[i + 1].trim().replace(/\*\*|\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') })
    } else if (zeilen.every((z) => z.startsWith('> '))) {
      html.push(`<blockquote>${inline(zeilen.map((z) => z.slice(2)).join(' '))}</blockquote>`)
    } else if (zeilen.every((z) => /^- /.test(z))) {
      html.push(`<ul>\n${zeilen.map((z) => `  <li>${inline(z.slice(2))}</li>`).join('\n')}\n</ul>`)
    } else if (zeilen.every((z) => /^\d+\. /.test(z))) {
      html.push(`<ol>\n${zeilen.map((z) => `  <li>${inline(z.replace(/^\d+\. /, ''))}</li>`).join('\n')}\n</ol>`)
    } else if (zeilen.length >= 2 && zeilen.every((z) => z.startsWith('|')) && /^\|[\s:|-]+\|$/.test(zeilen[1])) {
      const zellen = (z) => z.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
      const rechts = zellen(zeilen[1]).map((c) => c.endsWith(':'))
      const td = (c, k, tag) => `<${tag}${rechts[k] ? ' class="num"' : ''}>${inline(c)}</${tag}>`
      html.push(`<div class="scroll"><table>\n<thead><tr>${zellen(zeilen[0]).map((c, k) => td(c, k, 'th')).join('')}</tr></thead>\n<tbody>\n` +
        zeilen.slice(2).map((z) => `<tr>${zellen(z).map((c, k) => td(c, k, 'td')).join('')}</tr>`).join('\n') + `\n</tbody></table></div>`)
    } else {
      html.push(`<p>${inline(zeilen.join(' '))}</p>`)
    }
  }
  return { html: html.join('\n\n'), faq, abschnitte }
}

// Inhaltsverzeichnis: auf dem Telefon eine zugeklappte Zeile über der Grafik, ab 75rem steht es offen links neben dem
// Text (src/article.css, geöffnet von src/article.ts). Ohne JavaScript bleibt es zum Aufklappen.
function inhaltsverzeichnis(abschnitte) {
  if (abschnitte.length < 4) return ''
  return `<details class="inhalt">
          <summary>Inhalt</summary>
          <ol>${abschnitte.map((x) => `<li><a href="#${x.id}">${esc(x.titel)}</a></li>`).join('')}</ol>
        </details>`
}

// Rückt HTML für die Lesbarkeit des Quelltexts ein, aber nie innerhalb von <pre>: Dort wäre jede
// Einrückung sichtbar.
function einruecken(html, tiefe = '        ') {
  let inPre = false
  return html.split('\n').map((z) => {
    const zeile = inPre ? z : tiefe + z
    if (/<pre[\s>]/.test(z)) inPre = true
    if (/<\/pre>/.test(z)) inPre = false
    return zeile
  }).join('\n')
}

// ---------- Animierte Grafik ----------
// Die Grafik zum Artikel, direkt unter dem ersten Absatz: Wer den Artikel öffnet, sieht nach drei, vier
// Sätzen die Entwicklung laufen. Sie läuft in einem iframe (grafik.html, src/grafik/). Es trägt die Adresse
// nur als data-src: src/article.ts setzt sie erst, wenn der Rahmen wirklich in die Nähe des Bildschirms
// kommt (natives loading="lazy" lud schon ab gut 1.250 Pixeln Abstand jede Grafik der Seite und blockierte
// den Hauptthread bis zu 2 s, Lighthouse 10.12.2026). Bis dahin und ohne JavaScript zeigt das Standbild die
// Grafik. Das Format wählt die Grafik selbst: unter 560 Pixel Breite hochkant 4:5, sonst 16:9.
//
// Im Kopf eines Entwurfs überschreibt `grafik: <Datensatz> [bar|line|map]` den Datensatz des Posts,
// `grafik: keine` lässt sie weg.
// Live zeigt die Grafik nur freigegebene Datensätze (src/content/freigabe.ts). Eine Seite, die immer
// online ist, darf deshalb nur auf einen solchen zeigen – sonst stünde dort „noch nicht freigegeben“.
const freigegeben = (id) => (FREIGABE.datensaetzeOhnePost ?? []).includes(id) || POSTS.some((p) => p.sampleId === id && (FREIGABEFAEHIG.has(p.status) || p.vorabOnline))
function grafikVon(kopfwert, sampleId, { mussFrei = false } = {}) {
  if (kopfwert === 'keine') return null
  const [id, art] = (kopfwert || sampleId || '').split(/\s+/)
  if (!id) return null
  if (!DATENSAETZE[id]) throw new Error(`grafik: Datensatz „${id}“ gibt es nicht in ${sitePfad('samples/index.ts')}`)
  if (mussFrei && !freigegeben(id)) throw new Error(`grafik: Datensatz „${id}“ ist live noch nicht freigegeben`)
  if (art && !['bar', 'line', 'map'].includes(art)) throw new Error(`grafik: Diagrammart „${art}“ unbekannt (bar, line oder map)`)
  return { id, art }
}
// Standbild unter dem iframe (scripts/grafik-standbilder.mjs): sichtbar, bis die Grafik geladen ist, und für alle, die
// kein JavaScript ausführen, das Bild der Grafik. Der Alternativtext nennt den letzten Stand mit den größten Werten.
function standbildAlt(ds) {
  const zeilen = ds.daten?.rows ?? []
  const letzte = [...zeilen].reverse().find((r) => r.slice(1).some((v) => typeof v === 'number'))
  if (!letzte) return `Grafik: ${ds.titel}`
  const werte = ds.daten.headers.slice(1).map((h, i) => [h, letzte[i + 1]]).filter(([, v]) => typeof v === 'number')
    .sort((x, y) => y[1] - x[1]).slice(0, 4)
  const einheit = ds.einheit && !/^(anzahl|personen)$/i.test(ds.einheit) ? ` ${ds.einheit}` : ''
  const stand = `Grafik: ${ds.titel}. Stand ${letzte[0]}: ${werte.map(([h, v]) => `${h} ${v.toLocaleString('de-DE')}${einheit}`).join(', ')}`
  // Zeitreihen: dazu der Verlauf der größten Reihe (Anfang und Höchststand), sonst beschreibt der Text nur das Ende
  // (SEO-Audit 26.11.2026).
  const i = ds.daten.headers.indexOf(werte[0][0])
  const reihe = zeilen.filter((r) => typeof r[i] === 'number')
  if (reihe.length < 3) return stand
  const erste = reihe[0], hoch = reihe.reduce((m, r) => (r[i] > m[i] ? r : m))
  const z = (v) => `${v.toLocaleString('de-DE')}${einheit}`
  const verlauf = hoch === letzte || hoch[i] === letzte[i] ? `${erste[0]}: ${z(erste[i])}` : `${erste[0]}: ${z(erste[i])}, Höchststand ${hoch[0]}: ${z(hoch[i])}`
  return `${stand}. Verlauf ${werte[0][0]}: ${verlauf}`
}
// Beide Bilder tragen denselben Alternativtext: Das CSS blendet je nach Breite eines per display:none aus (article.css),
// Screenreader lesen also nur eins. Mit alt="" am schmalen Bild fehlte die Beschreibung genau auf dem Handy – dort, wo
// Google seit Mobile-First indexiert (lokales SEO-Audit 25.11.2026).
function standbild(g, tiefe) {
  const name = `${g.id}${g.art ? `-${g.art}` : ''}`
  const da = (f) => fs.existsSync(path.join(PUBLIC, 'grafik-bild', `${name}-${f}.webp`))
  if (!da('169') || !da('45')) return ''
  const alt = esc(standbildAlt(DATENSAETZE[g.id]))
  return `<img class="standbild breit" src="${tiefe}grafik-bild/${name}-169.webp" alt="${alt}" width="1056" height="594" loading="lazy" decoding="async" /><img class="standbild schmal" src="${tiefe}grafik-bild/${name}-45.webp" alt="${alt}" width="800" height="1000" loading="lazy" decoding="async" />`
}
function grafikFigur(g, { tiefe, csv, hinweis }) {
  const ds = DATENSAETZE[g.id]
  return `<figure class="grafik">
          <div class="grafik-rahmen">${standbild(g, tiefe)}<iframe data-src="${tiefe}grafik.html?d=${g.id}${g.art ? `&amp;art=${g.art}` : ''}" title="Animierte Grafik: ${esc(ds.titel)}"></iframe></div>
          <figcaption><span>${hinweis ?? esc(ds.titel)}${csv ? ` · <a href="${csv}" download>Daten als CSV</a>` : ''}</span><a class="knopf" href="${tiefe}studio/?beispiel=${g.id}">Im Studio öffnen</a></figcaption>
        </figure>`
}

// ---------- Seite ----------
function seite(a, { entwurf, alle }) {
  // Beiträge ohne Post (Anleitung, Exkurs) können im Kopf `linkedin_datum` und `linkedin` tragen, wenn sie
  // auf LinkedIn erschienen sind; dann zeigen sie Datum und Link wie ein Post aus dem Redaktionsplan.
  const post = a.anleitung ? { nr: 0, title: a.titel, refs: [], publishedOn: a.linkedin_datum, linkedInUrl: a.linkedin } : POSTS.find((p) => p.nr === a.post)
  if (!post) throw new Error(`${a.datei}: Post ${a.post} steht nicht im Redaktionsplan`)
  const tiefe = entwurf ? '../../' : '../'
  const { html, faq, abschnitte } = markdown(a.text)
  // Der erste Absatz ist die Antwort. Er steht als Lead direkt unter der Überschrift –
  // Antwortmaschinen und Vorschauen zitieren am ehesten den ersten Absatz.
  const [ersterBlock, ...restBloecke] = html.split('\n\n')
  if (!ersterBlock.startsWith('<p>')) throw new Error(`${a.datei}: Der Text muss mit einem Absatz beginnen, der die Frage beantwortet`)
  const lead = ersterBlock.replace(/^<p>/, '<p class="lead">').replace(/<a href="([a-z0-9-]+)\.html">(.*?)<\/a>/g, (m, slug, text) =>
    entwurf || alle.some((x) => x.slug === slug && x.live) ? m : text)
  // Relative Links im Text sind für beitrag/ geschrieben; die Vorschau liegt eine Ebene tiefer.
  // Links auf Artikel, die noch nicht online sind, werden im Live-Build zu reinem Text – sonst
  // führen sie ins Leere. Sobald der Zielartikel freigegeben ist, erscheint der Link von selbst.
  const entlinken = (h) => entwurf ? h : h.replace(/<a href="([a-z0-9-]+)\.html">(.*?)<\/a>/g, (m, slug, text) =>
    alle.some((x) => x.slug === slug && x.live) ? m : text)
  const rumpf = entlinken(restBloecke.join('\n\n').replace(/href="\.\.\//g, `href="${tiefe}`))
    // eslint-disable-next-line no-control-regex
    .replace(/\u0000GRAFIK ([a-z0-9-]+) (\w*)\u0000/g, (_, id, art) => grafikFigur(grafikVon(`${id} ${art}`.trim(), undefined, { mussFrei: a.live }), { tiefe, csv: !entwurf && DATENSAETZE[id]?.daten ? `${tiefe}daten/${id}.csv` : '' }))
    .replace(/<img src="(?!https?:|\.\.\/)/g, entwurf ? '<img src="../' : '<img src="')
    .replace(/href="(vorlagen\/)/g, `href="${tiefe}$1`)

  // Verweise auf andere Posts: auf deren Artikel, wenn es ihn gibt, sonst auf den Redaktionsplan.
  const verweise = (post.refs ?? []).map((r) => {
    const ziel = alle.find((x) => x.post === r && (entwurf || x.live))
    const titel = POSTS.find((p) => p.nr === r)?.title ?? `Post ${r}`
    return ziel ? `<a href="${ziel.slug}.html">${esc(titel)}</a>` : `<a href="${tiefe}studio/#redaktionsplan">${esc(titel)}</a>`
  })

  const basis = BASIS
  const ogBild = fs.existsSync(path.join(PUBLIC, ZIEL, 'og', `${a.slug}.png`)) && basis ? `${basis}/${ZIEL}/og/${a.slug}.png` : ''
  // Datensatz des Posts; bei Beiträgen ohne Post (Anleitung, Exkurs) der der Grafik.
  const dsId = post.sampleId ?? grafikVon(a.grafik)?.id
  const ds = dsId ? DATENSAETZE[dsId] : undefined
  const csv = ds?.daten && !entwurf ? `${tiefe}daten/${ds.id}.csv` : ''
  const jsonld = [{
    '@context': 'https://schema.org', '@type': 'Article',
    headline: a.titel, description: a.beschreibung, inLanguage: 'de-DE',
    author: AUTOR,
    ...(a.veroeffentlicht ? { datePublished: a.veroeffentlicht } : {}),
    dateModified: a.geaendert,
    ...(ogBild ? { image: ogBild } : {}),
    ...(basis ? { mainEntityOfPage: `${basis}/${ZIEL}/${a.slug}.html` } : {}),
    // Zugehörigkeit zur Seite und Herausgeber: dieselbe Person wie der Autor (privat betrieben, keine Organisation).
    ...(basis ? { isPartOf: { '@type': 'WebSite', name: L.siteName, url: `${basis}/` } } : {}),
    publisher: AUTOR,
    about: a.frage,
  }]
  // Der Datensatz als eigenes Objekt: macht ihn für die Google-Datensatzsuche auffindbar und
  // gibt Antwortmaschinen eine zitierfähige Quelle mit Zeitraum und Herkunft.
  // Exkurse und Anleitungen (Oktoberfest, Weltkarte) zeigen eine Grafik als Beispiel, sind aber kein Datensatz dieser
  // Seite: Als Dataset ausgezeichnet, verwässerten sie das Profil in der Datensatzsuche (SEO-Prüfung 09.11.2026).
  if (ds?.daten && !istBeispiel(a)) {
    const jahre = ds.daten.rows.map((r) => String(r[0])).filter((j) => /^\d{4}$/.test(j))
    jsonld.push({
      '@context': 'https://schema.org', '@type': 'Dataset',
      // Beschreibung des Datensatzes selbst (Kachel-Text), nicht des Artikels – der Artikel nennt oft Zahlen, die nicht im
      // Datensatz stehen (SEO-Audit 26.11.2026).
      name: ds.titel, description: `${ds.untertitel ?? ds.titel}. ${ds.kachel || a.beschreibung}`,
      ...(a.veroeffentlicht ? { datePublished: a.veroeffentlicht } : {}),
      creator: AUTOR, publisher: AUTOR, inLanguage: 'de-DE', isAccessibleForFree: true,
      ...(a.suchbegriffe ? { keywords: a.suchbegriffe.split(',').map((k) => k.trim()).filter(Boolean) } : {}),
      // Lizenz nur, wenn der Herausgeber eine festgelegt hat (Profil); ohne Angabe meldet die Datensatzsuche eine Warnung.
      ...(PROFIL.datenLizenz ? { license: PROFIL.datenLizenz } : {}),
      ...(jahre.length ? { temporalCoverage: `${jahre[0]}/${jahre.at(-1)}` } : {}),
      spatialCoverage: PROFIL.raum(ds.id),
      variableMeasured: ds.daten.headers.slice(1).map((h) => ({ '@type': 'PropertyValue', name: ds.titel.includes(h) ? h : `${ds.titel}: ${h}`, ...(ds.einheit ? { unitText: ds.einheit } : {}) })),
      ...(ds.quelleUrl ? { isBasedOn: ds.quelleUrl } : {}),
      ...(ds.quelle ? { citation: ds.quelle } : {}),
      dateModified: a.geaendert,
      ...(basis && PROFIL.seiten.some((s) => s.pfad === 'artikel/datenherkunft.html') ? { includedInDataCatalog: { '@type': 'DataCatalog', name: `${L.siteName}: Datenherkunft`, url: `${basis}/artikel/datenherkunft.html` } } : {}),
      ...(basis ? { url: `${basis}/${ZIEL}/${a.slug}.html`, distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${basis}/daten/${ds.id}.csv` } } : {}),
    })
  }
  // Anleitung: die Schritte als HowTo, aus den ###-Überschriften unter „Schritt für Schritt“.
  if (a.anleitung) {
    const teil = a.text.split(/\n## /).find((t) => /^Schritt für Schritt/.test(t)) ?? ''
    const schritte = [...teil.matchAll(/^### (.+)$/gm)].map((m) => m[1].replace(/^\d+\.\s*/, ''))
    if (schritte.length) jsonld.push({
      '@context': 'https://schema.org', '@type': 'HowTo', name: a.titel, description: a.beschreibung, inLanguage: 'de-DE',
      tool: { '@type': 'HowToTool', name: `Studio von ${L.siteName}` },
      step: schritte.map((name, i) => ({ '@type': 'HowToStep', position: i + 1, name })),
    })
  }
  if (faq.length) {
    jsonld.push({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })),
    })
  }
  // Brotkrumen Start › Alle Artikel › Thema › Artikel, sichtbar und als BreadcrumbList. Das Thema ist das
  // Kapitel der Übersicht (Anker beitrag/#arc), Artikel ohne Post landen unter „Mehr“.
  const arc = ARCS.find((x) => x.id === post.arc)
  const kapitel = a.anleitung || !arc ? { label: 'Auswertungen, Exkurse und Anleitungen', anker: 'mehr' } : { label: arc.label, anker: arc.id }
  const krumen = [
    { name: L.siteName, href: tiefe || './', item: basis ? `${basis}/` : '' },
    { name: 'Alle Artikel', href: entwurf ? '../' : './', item: basis ? `${basis}/${ZIEL}/` : '' },
    { name: kapitel.label, href: `${entwurf ? '../' : './'}#${kapitel.anker}`, item: basis ? `${basis}/${ZIEL}/#${kapitel.anker}` : '' },
  ]
  jsonld.push({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [...krumen, { name: a.titel, item: basis ? `${basis}/${ZIEL}/${a.slug}.html` : '' }]
      .map((k, i) => ({ '@type': 'ListItem', position: i + 1, name: k.name, ...(k.item ? { item: k.item } : {}) })),
  })

  const g = grafikVon(a.grafik, post.sampleId, { mussFrei: a.live })
  const bild = g ? grafikFigur(g, { tiefe, csv })
    : fs.existsSync(path.join(PUBLIC, ZIEL, `${a.slug}.png`))
      ? `<figure><img src="${tiefe}${ZIEL}/${a.slug}.png" alt="${esc(post.title)}" loading="lazy" /></figure>` : ''

  return `<!doctype html>
<html lang="de" data-brand="klar">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(a.titel.length + L.siteName.length + 3 <= 60 ? `${a.titel} | ${L.siteName}` : a.titel)}</title>
    <meta name="description" content="${esc(a.beschreibung)}" />
${entwurf ? '    <meta name="robots" content="noindex, nofollow" />\n' : ''}    <link rel="icon" href="${tiefe}favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="${tiefe}favicon-96.png" sizes="96x96" type="image/png" />
    <link rel="icon" href="${tiefe}favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="${tiefe}apple-touch-icon.png" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${esc(a.titel)}" />
    <meta property="og:description" content="${esc(a.beschreibung)}" />
    <meta property="og:locale" content="de_DE" />
    <meta property="og:site_name" content="${esc(L.siteName)}" />
${ogBild ? `    <meta property="og:image" content="${ogBild}" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta property="og:image:alt" content="${esc(`${a.titel} – ${L.siteName}`)}" />\n    <meta name="twitter:card" content="summary_large_image" />\n` : ''}${a.veroeffentlicht ? `    <meta property="article:published_time" content="${a.veroeffentlicht}" />\n` : ''}    <meta property="article:modified_time" content="${a.geaendert}" />
    <script type="application/ld+json">${JSON.stringify(jsonld.length === 1 ? jsonld[0] : jsonld)}</script>
    <script type="module" src="/src/article.ts"></script>
  </head>
  <body>
${entwurf ? `    <p class="entwurf">Entwurf · ${a.bereit ? 'bereit zur Freigabe' : 'noch nicht bereit'} · nicht öffentlich</p>\n` : ''}    <!--rahmen:kopf-->

    <main class="wrap">
      <article>
        <nav class="brotkrumen" aria-label="Brotkrumen"><ol>${krumen.map((k) => `<li><a href="${k.href}">${esc(k.name)}</a></li>`).join('')}</ol></nav>
        <div class="meta kennzeile">${a.art === 'exkurs' ? 'Exkurs · Neu im Studio' : a.art === 'auswertung' ? 'Sonderauswertung' : a.anleitung ? 'Anleitung' : `Visite ${visiteVon(post.nr)} · Post ${post.nr}: ${esc(post.title)}`}</div>
        <h1>${esc(a.titel)}</h1>
        ${lead}
        <p class="meta">Stand ${datumDe(a.stand)} · von <a href="${tiefe}ueber-das-projekt.html">${esc(L.operator)}</a>${post.publishedOn ? ` · auf LinkedIn seit ${datumDe(post.publishedOn)}` : ''}</p>
        ${inhaltsverzeichnis(abschnitte)}
        ${bild}
${einruecken(rumpf)}
        <aside class="kasten">
${csv ? `          <p><a href="${csv}" download>Daten als CSV herunterladen</a> · ${esc(ds.titel)}</p>\n` : ''}${post.sampleId ? `          <p><a href="${tiefe}studio/?beispiel=${post.sampleId}">Datensatz im Studio öffnen und selbst animieren</a></p>\n` : ''}${post.linkedInUrl ? `          <p><a href="${post.linkedInUrl}" rel="noopener">Zum Beitrag auf LinkedIn</a></p>\n` : ''}${verweise.length ? `          <p>Baut auf: ${verweise.join(' · ')}</p>\n` : ''}          <p><a href="${tiefe}artikel/datenherkunft.html">Woher die Zahlen kommen</a> · <a href="${entwurf ? '../' : './'}">Alle Artikel von ${esc(L.siteName)}</a></p>
${basis ? `          <p class="zitieren">So zitieren: ${esc(L.operator)} (${a.geaendert.slice(0, 4)}): ${esc(a.titel)}. ${esc(L.siteName)}, Stand ${datumDe(a.geaendert)}. <span class="url">${basis}/${ZIEL}/${a.slug}</span></p>\n` : ''}        </aside>
      </article>
    </main>
    <!--rahmen:fuss-->
  </body>
</html>
`
}

// ---------- Kennzahlen am Rand ----------
// Breite Bildschirme hatten links und rechts der Textspalte nur Leerraum. Dort stehen jetzt je sechs Kennzahlen,
// jede ein Link auf ihren Artikel. Die Zahl gehört zum Artikel und steht in seinem Kopf:
//   kennzahl: beruf/1 | 34.476 | Tierärztinnen und Tierärzte tätig | 2025
// Der Wert muss so im Artikel stehen (Mio. = Millionen, % = Prozent, € = Euro), sonst bricht der Lauf ab:
// Eine Zahl am Rand, die der Artikel nicht mehr trägt, wäre eine zweite Wahrheit.
const LEISTEN = PROFIL.leisten
function kennzahlVon(a) {
  if (!a.kennzahl) return undefined
  const [ort = '', wert, text, jahr] = a.kennzahl.split('|').map((x) => x.trim())
  const [gruppe, rang] = ort.split('/')
  if (!LEISTEN.some(([id]) => id === gruppe) || !Number(rang) || !wert || !text || !jahr) {
    throw new Error(`${a.datei}: kennzahl als „gruppe/rang | Wert | Text | Jahr“, Gruppe ${LEISTEN.map(([id]) => id).join(' oder ')}`)
  }
  const ausgeschrieben = wert.replace(/^\+\s*/, '').replace(/\s*Mio\.$/, ' Millionen').replace(/\s*%$/, ' Prozent').replace(/\s*€$/, ' Euro')
  if (!a.text.replace(/\*\*/g, '').includes(ausgeschrieben)) throw new Error(`${a.datei}: Kennzahl „${wert}“ steht so nicht im Artikel (gesucht „${ausgeschrieben}“)`)
  return { gruppe, rang: Number(rang), wert, text, jahr, slug: a.slug }
}
const kachel = (k, pfad) => `<a class="kz" href="${pfad}${k.slug}.html"><span class="kz-wert">${esc(k.wert)}</span> <span class="kz-text">${esc(k.text)}</span> <span class="kz-jahr">${esc(k.jahr)}</span></a>`
// Die Leisten stehen im Quelltext hinter dem Hauptteil (zuerst liest man den Artikel), das Raster setzt sie
// links und rechts daneben. Unter 75rem sind sie ausgeblendet; dort zeigt die Übersicht ein Band (`kennzahlBand`).
function kennzahlLeisten(live, pfad) {
  const alle = live.map(kennzahlVon).filter(Boolean)
  return LEISTEN.map(([id, titel]) => ({ id, titel, liste: alle.filter((k) => k.gruppe === id).sort((x, y) => x.rang - y.rang) }))
    .filter((l) => l.liste.length)
    .map((l) => `    <aside class="leiste leiste-${l.id}" aria-labelledby="leiste-${l.id}">
      <p class="leiste-titel" id="leiste-${l.id}">${esc(l.titel)}</p>
      <ul>
${l.liste.map((k) => `        <li>${kachel(k, pfad)}</li>`).join('\n')}
      </ul>
    </aside>`).join('\n')
}
function kennzahlBand(live, pfad) {
  const alle = live.map(kennzahlVon).filter(Boolean)
  const reihe = LEISTEN.flatMap(([id]) => alle.filter((k) => k.gruppe === id).sort((x, y) => x.rang - y.rang))
  return reihe.length ? `      <section class="kz-band" aria-label="Kennzahlen aus den Artikeln">
        <ul>
${reihe.map((k) => `          <li>${kachel(k, pfad)}</li>`).join('\n')}
        </ul>
      </section>
` : ''
}

// ---------- Übersicht aller Live-Artikel ----------
// Die Drehscheibe für interne Links: Jeder Artikel ist von hier aus einen Klick entfernt, und
// Crawler ohne JavaScript finden die Reihe, ohne die Single-Page-Anwendung ausführen zu müssen.
function uebersicht(live) {
  const nachKapitel = [
    ...ARCS.map((arc) => ({ arc, liste: live.filter((a) => POSTS.find((p) => p.nr === a.post)?.arc === arc.id) })),
    { arc: { label: 'Sonderauswertungen, Exkurse und Anleitungen' }, liste: live.filter((a) => a.anleitung) },
  ].filter((k) => k.liste.length)
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage',
    name: L.siteName, inLanguage: 'de-DE',
    description: PROFIL.uebersicht.collectionDescription,
    author: AUTOR,
    // Datum des jüngsten Artikels, wie lastmod der Übersicht in der Sitemap.
    dateModified: live.map((a) => a.geaendert).sort().at(-1),
    ...(BASIS ? { url: `${BASIS}/${ZIEL}/` } : {}),
    mainEntity: { '@type': 'ItemList', itemListElement: live.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.titel, ...(BASIS ? { url: `${BASIS}/${ZIEL}/${a.slug}.html` } : {}) })) },
  }
  return `<!doctype html>
<html lang="de" data-brand="klar">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(PROFIL.uebersicht.title)}</title>
    <meta name="description" content="${esc(PROFIL.uebersicht.description)}" />
    <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="../favicon-96.png" sizes="96x96" type="image/png" />
    <link rel="icon" href="../favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="../apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(PROFIL.uebersicht.ogTitle)}" />
    <meta property="og:description" content="${esc(PROFIL.uebersicht.ogDescription)}" />
    <meta property="og:locale" content="de_DE" />
    <script type="application/ld+json">${JSON.stringify(BASIS ? [jsonld, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: L.siteName, item: `${BASIS}/` },
      { '@type': 'ListItem', position: 2, name: 'Alle Artikel', item: `${BASIS}/${ZIEL}/` },
    ] }] : jsonld)}</script>
    <script type="module" src="/src/article.ts"></script>
  </head>
  <body>
    <!--rahmen:kopf-->
    <div class="mit-leisten">
    <main class="wrap">
      <div class="meta kennzeile">Archiv</div>
      <h1>Alle Artikel nach Thema</h1>
      <p class="lead">${PROFIL.uebersicht.lead(live.length)}</p>
${kennzahlBand(live, '')}      <nav class="sprung" aria-label="Themen">
        <ul>${nachKapitel.map((k) => `<li><a href="#${k.arc.id ?? 'mehr'}">${esc(k.arc.id ? k.arc.label : 'Auswertungen & mehr')} <span>${k.liste.length}</span></a></li>`).join('')}</ul>
      </nav>
${nachKapitel.map((k) => `      <h2 id="${k.arc.id ?? 'mehr'}">${esc(k.arc.label)}</h2>
      <p>${esc(k.arc.claim ?? PROFIL.uebersicht.sonstigesClaim)}</p>
      <ul class="liste">
${k.liste.map((a) => `        <li><a href="${a.slug}.html">${esc(a.titel)}</a><br />${esc(a.beschreibung)}</li>`).join('\n')}${PROFIL.uebersicht.kapitelExtra[k.arc.id] ?? ''}
      </ul>`).join('\n')}
      <p class="meta">Dazu: <a href="../artikel/datenherkunft.html">Woher die Zahlen kommen</a> · <a href="../ueber-das-projekt.html">Über das Projekt</a> · <a href="../studio/#redaktionsplan">Redaktionsplan</a></p>
    </main>
${kennzahlLeisten(live, '')}
    </div>
    <!--rahmen:fuss-->
  </body>
</html>
`
}

// ---------- Startseite ----------
// Die Wurzel der Seite ist das Magazin, nicht das Werkzeug: Die meisten kommen über einen LinkedIn-Beitrag
// und mit dem Telefon. Oben der neueste Artikel mit laufender Grafik, darunter alle Artikel, das Studio
// als Angebot für alle, die selbst animieren wollen. Alte Links auf das Studio (/?beispiel=…,
// /#redaktionsplan) leitet ein kleines Skript im Kopf nach /studio/ weiter; GitHub Pages kann keine
// Weiterleitung auf dem Server.
function startseite(live) {
  // Der Post des Tages (`naechster`) steht oben: Wer von LinkedIn auf die Startseite kommt, sucht ihn. Ohne
  // `publishedOn` sortierte er sonst nach seinem Entwurfsdatum hinter ältere Artikel.
  const aktuell = (a) => POSTS.find((p) => p.nr === a.post)?.status === 'naechster'
  const artikel = live.filter((a) => !a.anleitung || a.art === 'exkurs' || a.art === 'auswertung').sort((x, y) => Number(aktuell(y)) - Number(aktuell(x)) || (y.veroeffentlicht ?? '').localeCompare(x.veroeffentlicht ?? '') || (y.post ?? 0) - (x.post ?? 0))
  const neu = artikel.find((a) => grafikVon(a.grafik, POSTS.find((p) => p.nr === a.post)?.sampleId))
  const gNeu = neu && grafikVon(neu.grafik, POSTS.find((p) => p.nr === neu.post)?.sampleId)
  const csvNeu = gNeu && DATENSAETZE[gNeu.id]?.daten ? `daten/${gNeu.id}.csv` : ''
  const anleitungen = live.filter((a) => a.anleitung && a.art === 'anleitung')
  const themen = ARCS.map((arc) => ({ arc, n: live.filter((a) => POSTS.find((p) => p.nr === a.post)?.arc === arc.id).length })).filter((t) => t.n)
  // Häufige Fragen nur zu Artikeln, die live sind: Die Antwort verweist auf den Artikel, der die Zahl belegt.
  const faq = (PROFIL.start.faq ?? []).filter((f) => live.some((a) => a.slug === f.slug))
  const faqLd = faq.length ? `\n    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })) }).replace(/</g, '\\u003c')}</script>` : ''
  // Datenkatalog: alle Datensätze der live Artikel, je mit Artikel und CSV. Für die Google-Datensatzsuche und für
  // Antwortmaschinen, die eine Übersicht der verfügbaren Zeitreihen suchen.
  const katalog = []
  for (const a of live) {
    const dsId = POSTS.find((p) => p.nr === a.post)?.sampleId ?? (a.grafik && a.grafik !== 'keine' ? a.grafik.split(/\s+/)[0] : undefined)
    const ds = dsId && DATENSAETZE[dsId]
    if (!ds?.daten || istBeispiel(a) || !freigegeben(ds.id) || katalog.some((k) => k.id === ds.id)) continue
    const jahre = ds.daten.rows.map((r) => String(r[0])).filter((j) => /^\d{4}$/.test(j))
    katalog.push({ id: ds.id, ld: {
      '@type': 'Dataset', name: ds.titel, description: `${ds.untertitel ?? ds.titel}. ${a.beschreibung}`,
      ...(jahre.length ? { temporalCoverage: `${jahre[0]}/${jahre.at(-1)}` } : {}),
      spatialCoverage: PROFIL.raum(ds.id), creator: AUTOR, publisher: AUTOR,
      ...(PROFIL.datenLizenz ? { license: PROFIL.datenLizenz } : {}),
      ...(ds.quelle ? { citation: ds.quelle } : {}),
      ...(BASIS ? { url: `${BASIS}/${ZIEL}/${a.slug}.html`, distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${BASIS}/daten/${ds.id}.csv` } } : {}),
    } })
  }
  const katalogLd = katalog.length && BASIS ? `\n    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'DataCatalog', name: `${L.siteName}: Datensätze`, inLanguage: 'de-DE', url: `${BASIS}/`, creator: AUTOR, publisher: AUTOR, ...(PROFIL.datenLizenz ? { license: PROFIL.datenLizenz } : {}), dataset: katalog.map((k) => k.ld) }).replace(/</g, '\\u003c')}</script>` : ''
  return `<!doctype html>
<html lang="de" data-brand="klar">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script>(function () { var s = location.search, h = location.hash; if (/[?&]beispiel=/.test(s) || /^#(redaktionsplan|post-)/.test(h)) location.replace('studio/' + s + h) })()</script>
    <title>${esc(PROFIL.start.title)}</title>
    <meta name="description" content="${esc(PROFIL.start.description)}" />
    <meta name="theme-color" content="#0f3b3d" />
    <link rel="icon" href="favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="favicon-96.png" sizes="96x96" type="image/png" />
    <link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(PROFIL.start.ogTitle)}" />
    <meta property="og:description" content="${esc(PROFIL.start.ogDescription)}" />
    <meta property="og:locale" content="de_DE" />
    <meta property="og:site_name" content="${esc(L.siteName)}" />
    <script type="module" src="/src/article.ts"></script>${faqLd}${katalogLd}
  </head>
  <body>
    <!--rahmen:kopf-->
    <div class="mit-leisten">
    <main class="wrap">
      <h1>${esc(PROFIL.start.h1)}</h1>
      <p class="lead">${PROFIL.start.lead}</p>
${kennzahlBand(live, 'beitrag/')}${neu ? `      <section class="neu" aria-labelledby="neu-titel">
        <p class="meta">Neu${neu.veroeffentlicht && !aktuell(neu) ? ` · ${datumDe(neu.veroeffentlicht)}` : ''}</p>
        <h2 id="neu-titel"><a href="beitrag/${neu.slug}.html">${esc(neu.titel)}</a></h2>
        <p>${esc(neu.beschreibung)}</p>
        ${grafikFigur(gNeu, { tiefe: '', csv: csvNeu })}
        <p class="knoepfe"><a class="knopf" href="beitrag/${neu.slug}.html">Artikel lesen</a></p>
      </section>
` : ''}${artikel.length ? `      <h2>Zuletzt erschienen</h2>
      <ul class="liste kurz">
${artikel.filter((a) => a !== neu).slice(0, 5).map((a) => `        <li><a href="beitrag/${a.slug}.html">${esc(a.titel)}</a></li>`).join('\n')}
      </ul>
      <h2>Themen</h2>
      <ul class="liste themen">
${themen.map((t) => `        <li><a href="beitrag/#${t.arc.id}">${esc(t.arc.label)}</a> · ${t.n} Artikel<br />${esc(t.arc.claim)}</li>`).join('\n')}
${PROFIL.start.themenExtra}${live.some((a) => a.anleitung) ? `        <li><a href="beitrag/#mehr">Auswertungen, Exkurse und Anleitungen</a> · ${live.filter((a) => a.anleitung).length} Artikel<br />${esc(live.filter((a) => a.anleitung).map((a) => a.titel).join(' · '))}</li>\n` : ''}      </ul>
      <p class="meta"><a href="beitrag/">Alle ${live.length} Artikel nach Thema</a> · <a href="studio/#redaktionsplan">Was als Nächstes kommt</a></p>
` : ''}      <section class="selbst" aria-labelledby="selbst-titel">
        <h2 id="selbst-titel">Eigene Daten animieren</h2>
        <p>Jede Grafik dieser Seite entsteht im Studio: eine Tabelle hinein, ein MP4-Video heraus, als Bar Race, Line Race oder animierte Karte. Es läuft vollständig im Browser, die Daten verlassen das Gerät nicht. Am bequemsten am Rechner.</p>
        <p class="knoepfe"><a class="knopf" href="studio/">Studio öffnen</a><a class="knopf zweit" href="${PROFIL.datenformatUrl('')}">So muss die Tabelle aussehen</a></p>
${anleitungen.length ? `        <p class="meta">Anleitung: ${anleitungen.map((a) => `<a href="beitrag/${a.slug}.html">${esc(a.titel)}</a>`).join(' · ')}</p>\n` : ''}      </section>
${faq.length ? `      <section class="faq" aria-labelledby="faq-titel">
        <h2 id="faq-titel">Häufige Fragen</h2>
${faq.map((f) => `        <h3>${esc(f.frage)}</h3>\n        <p>${esc(f.antwort)} Mehr im Artikel <a href="beitrag/${f.slug}.html">${esc(live.find((a) => a.slug === f.slug).titel)}</a>.</p>`).join('\n')}
      </section>
` : ''}      <section class="ueber" aria-labelledby="ueber-titel">
${PROFIL.start.ueber}
      </section>
    </main>
${kennzahlLeisten(live, 'beitrag/')}
    </div>
    <!--rahmen:fuss-->
  </body>
</html>
`
}

// ---------- Lauf ----------
const dateien = fs.existsSync(QUELLE) ? fs.readdirSync(QUELLE).filter((f) => f.endsWith('.md') && f !== 'README.md').sort() : []
const artikel = dateien.map(lesen)

for (const a of artikel) kennzahlVon(a)
const doppelt = (feld) => artikel.map((a) => a[feld]).filter((v, i, xs) => v !== undefined && xs.indexOf(v) !== i)
if (doppelt('slug').length) throw new Error(`Doppelter slug: ${doppelt('slug').join(', ')}`)
if (doppelt('post').length) throw new Error(`Zwei Entwürfe für Post ${doppelt('post').join(', ')}`)

for (const a of artikel) {
  const post = POSTS.find((p) => p.nr === a.post)
  a.live = Boolean(FREIGABE.artikelLive && (a.anleitung || FREIGABEFAEHIG.has(post?.status) || post?.vorabOnline) && a.bereit)
  // Veröffentlichungsdatum des Artikels: das LinkedIn-Datum, sonst `erschienen` aus dem Kopf, sonst der Stand beim
  // Freischalten. `erschienen` braucht, wer den Stand eines schon erschienenen Beitrags ohne Post nachzieht – sonst
  // wanderte das Erscheinungsdatum mit und der Beitrag stünde wieder als „Neu“ auf der Startseite.
  a.veroeffentlicht = post?.publishedOn ?? a.linkedin_datum ?? a.erschienen ?? (a.live ? a.stand : undefined)
  // Geändert kann eine Seite erst sein, nachdem sie erschienen ist: Liegt der Stand (Prüfdatum der Zahlen) vor dem
  // Erscheinen, gilt für Schema, Meta und Sitemap das Erscheinungsdatum. Sichtbar bleibt „Stand“ das Prüfdatum.
  a.geaendert = a.veroeffentlicht && a.veroeffentlicht > a.stand ? a.veroeffentlicht : a.stand
}

fs.rmSync(ZIEL, { recursive: true, force: true })
const live = artikel.filter((a) => a.live)
if (live.length || mitEntwuerfen) fs.mkdirSync(ZIEL, { recursive: true })
for (const a of live) fs.writeFileSync(path.join(ZIEL, `${a.slug}.html`), seite(a, { entwurf: false, alle: artikel }))
if (live.length) fs.writeFileSync(path.join(ZIEL, 'index.html'), uebersicht(live))
// Die Startseite entsteht immer, auch ohne Live-Artikel: Sie ist die Wurzel der Seite.
fs.writeFileSync('index.html', startseite(live))

// CSV je Datensatz eines Live-Artikels. Nur freigegebene – dieselbe Regel wie für die Seiten.
fs.rmSync(DATEN_ZIEL, { recursive: true, force: true })
// Dazu die Datensätze weiterer Grafiken im Text (::grafik), auch sie bekommen ihren CSV-Download.
const imText = (a) => [...a.text.matchAll(/^::grafik ([a-z0-9-]+)/gm)].map((m) => m[1])
const csvIds = [...new Set(live.flatMap((a) => [POSTS.find((p) => p.nr === a.post)?.sampleId ?? grafikVon(a.grafik)?.id, ...imText(a)]).filter((id) => id && DATENSAETZE[id]?.daten))]
if (csvIds.length) fs.mkdirSync(DATEN_ZIEL, { recursive: true })
const zelle = (v) => v == null ? '' : /[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v)
for (const id of csvIds) {
  const { daten, quelle } = DATENSAETZE[id]
  // BOM und Semikolon nicht: Komma-CSV mit Punkt als Dezimaltrenner ist das, was Werkzeuge und
  // Antwortmaschinen zuverlässig lesen. Die Quelle steht in der letzten Zeile als Kommentar.
  const zeilen = [daten.headers, ...daten.rows].map((r) => r.map(zelle).join(','))
  fs.writeFileSync(path.join(DATEN_ZIEL, `${id}.csv`), zeilen.join('\n') + `\n# ${quelle ?? ''}\n`)
}
if (mitEntwuerfen) {
  fs.mkdirSync(ENTWURF, { recursive: true })
  for (const a of artikel) fs.writeFileSync(path.join(ENTWURF, `${a.slug}.html`), seite(a, { entwurf: true, alle: artikel }))
  fs.writeFileSync(path.join(ENTWURF, 'index.html'), `<!doctype html><html lang="de"><head><meta charset="UTF-8" /><meta name="robots" content="noindex, nofollow" /><title>Entwürfe</title><script type="module" src="/src/article.ts"></script></head><body><main class="wrap"><h1>Artikelentwürfe</h1><ol>\n${
    artikel.map((a) => `<li><a href="${a.slug}.html">${a.anleitung ? `Anleitung: ${esc(a.titel)}` : `Post ${a.post}: ${esc(POSTS.find((p) => p.nr === a.post)?.title ?? a.slug)}`}</a>${a.bereit ? '' : ' (noch nicht bereit)'}</li>`).join('\n')}\n</ol></main></body></html>\n`)
}

// Übersicht für Oberfläche, Sitemap und llms.txt. Deterministisch sortiert, damit sie nur bei
// echten Änderungen im Diff auftaucht.
const index = artikel.map((a) => ({ post: a.post, ...(a.anleitung ? { art: a.art } : {}), slug: a.slug, titel: a.titel, beschreibung: a.beschreibung, frage: a.frage, stand: a.stand, geaendert: a.geaendert, bereit: a.bereit, live: a.live }))
fs.writeFileSync(sitePfad('content/artikel-index.json'), JSON.stringify(index, null, 2) + '\n')

console.log(`Artikel: ${artikel.length} Entwürfe, ${artikel.filter((a) => a.bereit).length} bereit, ${live.length} online${FREIGABE.artikelLive ? '' : ' (Freigabe aus)'}${mitEntwuerfen ? `, Vorschau unter /${ENTWURF}/` : ''}`)

// ---------- Bereich „Datenformat“ ----------
// Eine Hauptseite und je Diagrammart eine Unterseite: wie eine Tabelle aussehen muss, damit das Studio
// sie liest. Gehört zu keinem Post und ist immer online, sobald `bereit: ja`. Jede Seite gibt es
// zusätzlich als Markdown unter /datenformat/<slug>.md, alle zusammen in /datenformat/datenformat.md –
// für KI-Assistenten, die daraus Datensätze erzeugen sollen.
const DF_QUELLE = sitePfad('content/datenformat')
const DF_ZIEL = 'datenformat'
const DF_MD = path.join(PUBLIC, 'datenformat')

function dfLesen(datei) {
  const roh = fs.readFileSync(path.join(DF_QUELLE, datei), 'utf8')
  const m = roh.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) throw new Error(`${datei}: Kopfbereich zwischen --- fehlt`)
  const kopf = {}
  for (const zeile of m[1].split('\n')) { const k = zeile.match(/^(\w+):\s*(.*)$/); if (k) kopf[k[1]] = k[2].trim() }
  for (const pflicht of ['slug', 'titel', 'menue', 'beschreibung', 'frage', 'stand', 'reihenfolge', 'bereit']) {
    if (!kopf[pflicht]) throw new Error(`${datei}: Feld „${pflicht}“ fehlt`)
  }
  return { datei, ...kopf, reihenfolge: Number(kopf.reihenfolge), bereit: kopf.bereit === 'ja', text: m[2].trim() }
}

const dfDatei = (s) => s.slug === 'index' ? 'index.html' : `${s.slug}.html`
const dfPfad = (s) => s.slug === 'index' ? `${DF_ZIEL}/` : `${DF_ZIEL}/${s.slug}.html`

function dfSeite(s, alle) {
  const { html, faq } = markdown(s.text)
  const [ersterBlock, ...rest] = html.split('\n\n')
  if (!ersterBlock.startsWith('<p>')) throw new Error(`${s.datei}: Der Text muss mit einem Absatz beginnen, der die Frage beantwortet`)
  const url = BASIS ? `${BASIS}/${dfPfad(s)}` : ''
  const jsonld = [{
    '@context': 'https://schema.org', '@type': 'TechArticle',
    headline: s.titel, description: s.beschreibung, inLanguage: 'de-DE',
    author: AUTOR, publisher: AUTOR, dateModified: s.stand, about: s.frage,
    ...(BASIS ? { image: `${BASIS}/og-standard.png` } : {}),
    ...(url ? { mainEntityOfPage: url } : {}),
  }, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: L.siteName, ...(BASIS ? { item: `${BASIS}/` } : {}) },
      // Die Hauptseite heißt im Menü „Überblick“; als Brotkrume steht sie für den ganzen Bereich.
      { '@type': 'ListItem', position: 2, name: 'Datenformat', ...(BASIS ? { item: `${BASIS}/${DF_ZIEL}/` } : {}) },
      ...(s.slug === 'index' ? [] : [{ '@type': 'ListItem', position: 3, name: s.menue, ...(url ? { item: url } : {}) }]),
    ],
  }]
  const teil = s.text.split(/\n## /).find((t) => /^Schritt für Schritt/.test(t)) ?? ''
  const schritte = [...teil.matchAll(/^### (.+)$/gm)].map((m) => m[1].replace(/^\d+\.\s*/, ''))
  if (schritte.length) jsonld.push({
    '@context': 'https://schema.org', '@type': 'HowTo', name: s.titel, description: s.beschreibung, inLanguage: 'de-DE',
    tool: { '@type': 'HowToTool', name: `Studio von ${L.siteName}` },
    step: schritte.map((name, i) => ({ '@type': 'HowToStep', position: i + 1, name })),
  })
  if (faq.length) jsonld.push({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })),
  })
  const nav = alle.map((x) => x.slug === s.slug
    ? `<li><strong aria-current="page">${esc(x.menue)}</strong></li>`
    : `<li><a href="${x.slug === 'index' ? './' : `${x.slug}.html`}">${esc(x.menue)}</a></li>`).join('')
  const titel = s.titel.length + L.siteName.length + 3 <= 60 ? `${s.titel} | ${L.siteName}` : s.titel
  return `<!doctype html>
<html lang="de" data-brand="klar">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(titel)}</title>
    <meta name="description" content="${esc(s.beschreibung)}" />
    <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="../favicon-96.png" sizes="96x96" type="image/png" />
    <link rel="icon" href="../favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="../apple-touch-icon.png" />
    <link rel="alternate" type="text/markdown" href="${s.slug}.md" title="Diese Seite als Markdown" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${esc(s.titel)}" />
    <meta property="og:description" content="${esc(s.beschreibung)}" />
    <meta property="og:locale" content="de_DE" />
    <meta property="og:site_name" content="${esc(L.siteName)}" />
    <meta property="article:modified_time" content="${s.stand}" />
    <script type="application/ld+json">${JSON.stringify(jsonld)}</script>
    <script type="module" src="/src/article.ts"></script>
  </head>
  <body>
    <!--rahmen:kopf-->

    <main class="wrap">
      <article>
        <div class="meta kennzeile">${s.slug === 'index' ? 'Datenformat' : `<a href="./">Datenformat</a> · ${esc(s.menue)}`}</div>
        <h1>${esc(s.titel)}</h1>
        ${ersterBlock.replace(/^<p>/, '<p class="lead">')}
        <p class="meta">Stand ${datumDe(s.stand)} · Datenstandard 1.0 · von ${esc(L.operator)} · <a href="${s.slug}.md">als Markdown</a></p>
${grafikVon(s.grafik, undefined, { mussFrei: true }) ? `        ${grafikFigur(grafikVon(s.grafik), { tiefe: '../', hinweis: `So sieht das Ergebnis aus: ${esc(DATENSAETZE[grafikVon(s.grafik).id].titel)}` })}\n` : ''}        <nav class="unternav" aria-label="Datenformat"><ul>${nav}</ul></nav>
${einruecken(rest.join('\n\n'))}
        <aside class="kasten">
          <p><a href="../studio/">Zum Studio</a> · <a href="../vorlagen/vorlage-zeitreihe.xlsx">Vorlage Zeitreihe</a> · <a href="../vorlagen/vorlage-weltkarte.xlsx">Vorlage Weltkarte</a> · <a href="../vorlagen/vorlage-bundeslaender.xlsx">Vorlage Bundesländer</a></p>
          <p>Alle Regeln in einer Datei für KI-Assistenten: <a href="datenformat.md">datenformat.md</a></p>
        </aside>
      </article>
    </main>
    <!--rahmen:fuss-->
  </body>
</html>
`
}

const dfDateien = fs.existsSync(DF_QUELLE) ? fs.readdirSync(DF_QUELLE).filter((f) => f.endsWith('.md')).sort() : []
const dfSeiten = dfDateien.map(dfLesen).sort((a, b) => a.reihenfolge - b.reihenfolge)
if (dfSeiten.length && !dfSeiten.some((x) => x.slug === 'index')) throw new Error(`${DF_QUELLE}: Hauptseite mit slug „index“ fehlt`)
const dfLive = dfSeiten.filter((x) => x.bereit)
fs.rmSync(DF_ZIEL, { recursive: true, force: true })
fs.rmSync(DF_MD, { recursive: true, force: true })
if (dfLive.length) {
  fs.mkdirSync(DF_ZIEL, { recursive: true })
  fs.mkdirSync(DF_MD, { recursive: true })
  // Markdown mit absoluten Adressen: Eine KI, die die Datei einzeln bekommt, kann relative Links nicht auflösen.
  const absolut = (t) => !BASIS ? t : t
    .replace(/\]\(\.\/\)/g, `](${BASIS}/${DF_ZIEL}/)`)
    .replace(/\]\(\.\.\/([^)]*)\)/g, `](${BASIS}/$1)`)
    .replace(/\]\(([a-z0-9-]+\.(html|md))\)/g, `](${BASIS}/${DF_ZIEL}/$1)`)
  const alsMd = (x) => `# ${x.titel}\n\nQuelle: ${BASIS ? `${BASIS}/${dfPfad(x)}` : dfPfad(x)} · Stand ${x.stand} · Datenstandard 1.0 · ${L.siteName}, ${L.operator}\n\n${absolut(x.text)}\n`
  for (const x of dfLive) {
    fs.writeFileSync(path.join(DF_ZIEL, dfDatei(x)), dfSeite(x, dfLive))
    fs.writeFileSync(path.join(DF_MD, `${x.slug}.md`), alsMd(x))
  }
  fs.writeFileSync(path.join(DF_MD, 'datenformat.md'), `# Datenformat für das Studio von ${L.siteName} (Datenstandard 1.0)\n\n> Wie eine Tabelle aussehen muss, damit das Studio daraus ein Bar Race, ein Line Race oder eine animierte Karte macht. Alle Seiten des Bereichs in einer Datei, gedacht für KI-Assistenten, die solche Tabellen erzeugen.\n\n${dfLive.map(alsMd).join('\n---\n\n')}`)
}
fs.writeFileSync(sitePfad('content/datenformat-index.json'), JSON.stringify(dfSeiten.map((x) => ({ slug: x.slug, pfad: dfPfad(x), titel: x.titel, menue: x.menue, beschreibung: x.beschreibung, frage: x.frage, stand: x.stand, bereit: x.bereit })), null, 2) + '\n')
console.log(`Datenformat: ${dfSeiten.length} Seiten, ${dfLive.length} online`)

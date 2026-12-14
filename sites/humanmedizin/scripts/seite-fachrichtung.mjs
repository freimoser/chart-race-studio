/**
 * Erzeugt die Seite „Praxissoftware nach Fachrichtung“ (seiten/artikel/praxissoftware-fachrichtung.html) und die CSV
 * dazu (public/tabellen/pvs-fachgruppen-2025.csv) aus den Rohdaten der KBV (data/raw/pvs-kbv-arztgruppen.csv).
 * Keine Zahl auf der Seite steht von Hand: Ändern sich die Rohdaten, Skript neu laufen lassen.
 *
 *   node sites/humanmedizin/scripts/seite-fachrichtung.mjs            schreiben
 *   node sites/humanmedizin/scripts/seite-fachrichtung.mjs --pruefen  nur vergleichen (pruefe-konsistenz.mjs)
 *
 * Suchnachfrage (Google-Autovervollständigung 10.12.2026): „praxissoftware kinderarzt / augenarzt / hno /
 * dermatologie / radiologie / urologie / neurologie / psychiatrie“. Die Überschriften nennen deshalb die
 * KBV-Arztgruppe und das Fachgebiet. Keine Bewertung von Software (sites/humanmedizin/CLAUDE.md).
 */
import fs from 'node:fs'
import path from 'node:path'
import { leseCsv } from '../../../scripts/lib/csv.mjs'

const H = 'sites/humanmedizin'
const ZIEL_HTML = path.join(H, 'seiten/artikel/praxissoftware-fachrichtung.html')
const ZIEL_CSV = path.join(H, 'public/tabellen/pvs-fachgruppen-2025.csv')
const BASIS = 'https://humanmedizin-in-zahlen.org'
const SEITE = `${BASIS}/artikel/praxissoftware-fachrichtung.html`
const QUELLE = 'https://update.kbv.de/ita-update/Service-Informationen/Installationsstatistiken/TOP_20_je_Fachgruppe.pdf'
const STAND = '2026-12-15'
const ABRUF = '26. Oktober 2026'

const ZEILEN = leseCsv(path.join(H, 'data/raw/pvs-kbv-arztgruppen.csv'))
if (ZEILEN.length !== 460) throw new Error(`erwartet 460 Zeilen, gefunden ${ZEILEN.length}`)

/** KBV-Arztgruppe → Anker, Überschrift (Gruppe und Fachgebiet, wie gesucht wird), Hinweis zur Abgrenzung. */
const GRUPPEN = {
  'Allgemeinmediziner': { id: 'allgemeinmedizin', fach: 'Allgemeinmedizin', grafik: 'pvs-allgemeinmediziner', artikel: 'praxissoftware-allgemeinmediziner', hinweis: 'Hausärztlich tätige Internisten zählt die KBV bei den Internisten, nicht hier.' },
  'Internisten': { id: 'innere-medizin', fach: 'Innere Medizin', grafik: 'pvs-internisten', artikel: 'praxissoftware-fachaerzte', hinweis: 'Die Gruppe umfasst fachärztliche und hausärztlich tätige Internisten.' },
  'Psychotherapeuten': { id: 'psychotherapie', fach: 'Psychotherapie', hinweis: 'Fast alle Installationen von Elefant und psyprax stehen in dieser Gruppe.' },
  'Frauenärzte': { id: 'gynaekologie', fach: 'Gynäkologie', grafik: 'pvs-frauenaerzte', seit: 2021, artikel: 'praxissoftware-fachaerzte' },
  'Kinderärzte': { id: 'kinderheilkunde', fach: 'Kinder- und Jugendmedizin', grafik: 'pvs-kinderaerzte', artikel: 'praxissoftware-fachaerzte' },
  'Orthopäden': { id: 'orthopaedie', fach: 'Orthopädie', grafik: 'pvs-orthopaeden', artikel: 'praxissoftware-fachaerzte' },
  'Nervenärzte': { id: 'neurologie-psychiatrie', fach: 'Neurologie und Psychiatrie', grafik: 'pvs-nervenaerzte', artikel: 'praxissoftware-fachaerzte', hinweis: 'Die KBV fasst in dieser Gruppe Nervenärzte, Neurologen und Psychiater zusammen.' },
  'Chirurgen': { id: 'chirurgie', fach: 'Chirurgie' },
  'Augenärzte': { id: 'augenheilkunde', fach: 'Augenheilkunde', grafik: 'pvs-augenaerzte', artikel: 'praxissoftware-fachaerzte' },
  'HNO-Ärzte': { id: 'hno', fach: 'Hals-Nasen-Ohren-Heilkunde' },
  'Hautärzte': { id: 'dermatologie', fach: 'Dermatologie', grafik: 'pvs-hautaerzte', linien: ['280', '457', '112', '462'], artikel: 'praxissoftware-fachaerzte' },
  'Urologen': { id: 'urologie', fach: 'Urologie', grafik: 'pvs-urologen', linien: ['280', '112', '457', '462'], artikel: 'praxissoftware-fachaerzte' },
  'Praktiker': { id: 'praktische-aerzte', fach: 'Praktische Ärzte', hinweis: 'Praktische Ärzte ohne Facharztbezeichnung, eine kleiner werdende Gruppe.' },
  'Anästhesisten': { id: 'anaesthesie', fach: 'Anästhesiologie' },
  'Radiologen': { id: 'radiologie', fach: 'Radiologie' },
  'Mund-Kiefer-Chirurgie': { id: 'mkg-chirurgie', fach: 'Mund-, Kiefer- und Gesichtschirurgie', hinweis: 'Hier führen Systeme aus der Zahnmedizin; MKG-Chirurgen sind in der Regel auch Zahnärzte.' },
  'Kind.Jug.Psychiater': { id: 'kinder-jugendpsychiatrie', fach: 'Kinder- und Jugendpsychiatrie', name: 'Kinder- und Jugendpsychiater' },
  'Neurochirurgen': { id: 'neurochirurgie', fach: 'Neurochirurgie' },
  'Laborärzte': { id: 'labormedizin', fach: 'Labormedizin', hinweis: 'Hier führen Laborinformationssysteme, keine Praxissoftware im engeren Sinn.' },
  'Nuklearmediziner': { id: 'nuklearmedizin', fach: 'Nuklearmedizin' },
  'Pathologen': { id: 'pathologie', fach: 'Pathologie' },
  'Sonstige Ärzte': { id: 'sonstige', fach: 'weitere Fachgebiete', hinweis: 'Fachgebiete ohne eigene Gruppe; dass ORBIS und SAP weit oben stehen, zeigt viele Krankenhausambulanzen.' },
  'Lungenärzte': { id: 'pneumologie', fach: 'Pneumologie', hinweis: 'Die KBV zählt hier nur 36 Installationen: Lungenfachärzte sind meist Fachärzte für Innere Medizin und stehen dann bei den Internisten.' },
}
// Systeme von Krankenhäusern und aus der Zahnmedizin: in den Tabellen gekennzeichnet, damit niemand sie für Arztpraxis-Software hält.
const KRANKENHAUS = /^(ORBIS|SAP |CGM MEDICO|iMedOne|RadCentre|ClinicCentre|Medico|i\/med)/
const ZAHN = /^(EVIDENT|DS-WIN|Z1|INFINITYQ)/

const de = (n, d = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const pz = (a, b) => de((100 * a) / b, 1)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const vorz = (n) => (n > 0 ? `+${de(n)}` : n < 0 ? `−${de(-n)}` : '±0')
const art = (s) => (KRANKENHAUS.test(s) ? ' <span class="meta">(Krankenhaus)</span>' : ZAHN.test(s) ? ' <span class="meta">(Zahnmedizin)</span>' : '')

const gruppen = Object.entries(GRUPPEN).map(([kbv, g]) => {
  const rs = ZEILEN.filter((r) => r.fachgruppe === kbv)
    .map((r) => ({ kbvId: r.kbv_id, system: r.system, anbieter: r.anbieter, n: Number(r.installationen), v: Number(r.installationen_vorquartal) }))
    .sort((a, b) => b.n - a.n || a.system.localeCompare(b.system))
  if (rs.length !== 20) throw new Error(`${kbv}: ${rs.length} statt 20 Systeme`)
  const summe = rs.reduce((s, r) => s + r.n, 0)
  const zuwachs = [...rs].sort((a, b) => (b.n - b.v) - (a.n - a.v))[0]
  return { kbv, name: g.name ?? kbv, ...g, rs, summe, zuwachs }
})
const unbekannt = [...new Set(ZEILEN.map((r) => r.fachgruppe))].filter((g) => !GRUPPEN[g])
if (unbekannt.length) throw new Error(`Gruppen ohne Eintrag: ${unbekannt.join(', ')}`)

const nachGroesse = [...gruppen].sort((a, b) => b.summe - a.summe)
const gross = nachGroesse.filter((g) => g.summe >= 1000)
const MEDISTAR = 'CGM MEDISTAR BLACK PRO'
const medistarVorn = gross.filter((g) => g.rs[0].system === MEDISTAR)
const andereVorn = gross.filter((g) => g.rs[0].system !== MEDISTAR && g.kbv !== 'Psychotherapeuten')
const top20Gesamt = gruppen.reduce((s, g) => s + g.summe, 0)
const G = Object.fromEntries(gruppen.map((g) => [g.kbv, g]))

const satz = (g) => {
  const [a, b, c] = g.rs
  const wachs = g.zuwachs.n - g.zuwachs.v > 0
    ? ` Am stärksten zugelegt hat gegenüber dem 30.09.2025 ${esc(g.zuwachs.system)} (${vorz(g.zuwachs.n - g.zuwachs.v)}).`
    : ''
  return `Ende 2025 führt <strong>${esc(a.system)}</strong> mit ${de(a.n)} Installationen, ${pz(a.n, g.summe)} Prozent der 20 größten Systeme der Gruppe. Dahinter folgen ${esc(b.system)} (${de(b.n)}) und ${esc(c.system)} (${de(c.n)}).${wachs}`
}
const zeigen = (g) => (g.summe >= 1000 ? 5 : 3)
// Verlauf als Grafik, wo es eine Zeitreihe gibt (Datensätze aus build-samples.mjs, Standbilder aus grafik-standbilder.mjs).
// Der Alternativtext nennt die vier größten Arztsysteme Ende 2025 (ohne Krankenhaussysteme) bzw. die Linien der Grafik.
const grafik = (g) => {
  if (!g.grafik) return ''
  for (const f of ['169', '45']) if (!fs.existsSync(path.join(H, 'public/grafik-bild', `${g.grafik}-${f}.webp`))) throw new Error(`Standbild ${g.grafik}-${f}.webp fehlt`)
  const titel = `Praxissoftware der ${g.name}, ${g.seit ?? 2020} bis 2025`
  const alt = esc(`Grafik: ${titel}. Stand 2025: ${(g.linien ? g.linien.map((k) => g.rs.find((r) => r.kbvId === k)) : g.rs.filter((r) => !KRANKENHAUS.test(r.system)).slice(0, 4)).map((r) => `${r.system} ${de(r.n)}`).join(', ')} Installationen`)
  return `
        <figure class="grafik">
          <div class="grafik-rahmen"><img class="standbild breit" src="../grafik-bild/${g.grafik}-169.webp" alt="${alt}" width="1056" height="594" loading="lazy" decoding="async" /><img class="standbild schmal" src="../grafik-bild/${g.grafik}-45.webp" alt="${alt}" width="800" height="1000" loading="lazy" decoding="async" /><iframe data-src="../grafik.html?d=${g.grafik}" title="Animierte Grafik: ${esc(titel)}"></iframe></div>
          <figcaption><span>${esc(titel)} · <a href="../daten/${g.grafik}.csv" download>Daten als CSV</a></span><a class="knopf" href="../studio/?beispiel=${g.grafik}">Im Studio öffnen</a></figcaption>
        </figure>
        <p>Wie sich die Gruppe seit ${g.seit ?? 2020} verschoben hat: <a href="../beitrag/${g.artikel}.html">${g.artikel === 'praxissoftware-fachaerzte' ? 'Praxissoftware bei Fachärzten' : 'Praxissoftware der Allgemeinmediziner'}</a>.</p>`
}
const abschnitt = (g) => `
        <h2 id="${g.id}">${esc(g.name)}: Praxissoftware in der ${esc(g.fach)}</h2>
        <p>${satz(g)}${g.hinweis ? ` ${esc(g.hinweis)}` : ''}</p>
        <div class="scroll"><table>
          <thead><tr><th class="num">Platz</th><th>System</th><th>Anbieter</th><th class="num">Installationen</th><th class="num">zum Vorquartal</th></tr></thead>
          <tbody>
${g.rs.slice(0, zeigen(g)).map((r, i) => `            <tr><td class="num">${i + 1}</td><td>${esc(r.system)}${art(r.system)}</td><td>${esc(r.anbieter)}</td><td class="num">${de(r.n)}</td><td class="num">${vorz(r.n - r.v)}</td></tr>`).join('\n')}
          </tbody>
        </table></div>${grafik(g)}`

const FRAGEN = ['Kinderärzte', 'Frauenärzte', 'Augenärzte', 'Hautärzte', 'Orthopäden', 'Radiologen', 'Nervenärzte', 'Urologen', 'HNO-Ärzte'].map((k) => {
  const g = G[k], [a, b, c] = g.rs
  return {
    frage: `Welche Praxissoftware nutzen ${g.name === 'Nervenärzte' ? 'Neurologen und Psychiater' : g.name}?`,
    antwort: `In der KBV-Arztgruppe ${g.name} führt Ende 2025 ${a.system} mit ${de(a.n)} Installationen, vor ${b.system} (${de(b.n)}) und ${c.system} (${de(c.n)}). Gezählt sind Installationen in den Abrechnungen, nicht Praxen.`,
  }
})

const titel = 'Praxissoftware nach Fachrichtung: Top-Systeme je Fachgruppe'
const beschreibung = `Welche Praxissoftware Kinderärzte, Frauenärzte, Augenärzte, Radiologen und 19 weitere Fachgruppen nutzen, laut KBV-Statistik Ende 2025.`
if (titel.length > 60) throw new Error(`Titel ${titel.length} Zeichen`)
if (beschreibung.length > 155) throw new Error(`Beschreibung ${beschreibung.length} Zeichen`)
const h1 = 'Praxissoftware nach Fachrichtung: welche Systeme Fachärzte nutzen'
const ogBeschreibung = `In ${medistarVorn.length} von ${gross.length} großen Fachgruppen führt CGM MEDISTAR. Bei Augenärzten liegt FIDUS vorn, bei Radiologen medavis RIS, bei Allgemeinmedizinern medatixx.`

const jsonld = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Article', headline: h1, description: beschreibung, inLanguage: 'de-DE', url: SEITE,
      mainEntityOfPage: SEITE, image: `${BASIS}/og/artikel-praxissoftware-fachrichtung.png`,
      datePublished: STAND, dateModified: STAND,
      author: { '@id': `${BASIS}/ueber-das-projekt.html#thomas-freimoser` }, publisher: { '@id': `${BASIS}/ueber-das-projekt.html#thomas-freimoser` },
      isBasedOn: QUELLE, about: ['Praxisverwaltungssystem', 'Praxissoftware', 'Fachärzte', 'Kassenärztliche Bundesvereinigung'],
    },
    {
      '@type': 'Dataset',
      name: 'Praxissoftware je Fachgruppe: die 20 größten Systeme in 23 KBV-Arztgruppen, Ende 2025',
      description: 'Installationen der 20 größten Praxisverwaltungssysteme je Arztgruppe laut KBV-Installationsstatistik zum 31.12.2025, mit Vorquartal 30.09.2025 und Anbieter.',
      url: SEITE, inLanguage: 'de-DE', temporalCoverage: '2025-09-30/2025-12-31', spatialCoverage: 'Deutschland',
      creator: { '@id': `${BASIS}/ueber-das-projekt.html#thomas-freimoser` }, isBasedOn: [QUELLE],
      variableMeasured: ['Installationen 31.12.2025', 'Installationen 30.09.2025'], isAccessibleForFree: true,
      keywords: ['Praxissoftware', 'Praxisverwaltungssystem', 'Fachrichtung', 'KBV-Installationsstatistik', 'Arztgruppe'],
      includedInDataCatalog: { '@type': 'DataCatalog', name: 'Humanmedizin in Zahlen: Datenherkunft', url: `${BASIS}/artikel/datenherkunft.html` },
      distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${BASIS}/tabellen/pvs-fachgruppen-2025.csv` },
    },
    { '@type': 'FAQPage', mainEntity: FRAGEN.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Humanmedizin in Zahlen', item: `${BASIS}/` },
      { '@type': 'ListItem', position: 2, name: 'Praxisverwaltungssysteme', item: `${BASIS}/artikel/praxisverwaltungssysteme-deutschland.html` },
      { '@type': 'ListItem', position: 3, name: 'Nach Fachrichtung', item: SEITE },
    ] },
  ],
}

const html = `<!doctype html>
<html lang="de" data-brand="klar">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${titel}</title>
    <meta name="dcterms.modified" content="${STAND}" />
    <meta name="description" content="${esc(beschreibung)}" />
    <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="../favicon-96.png" sizes="96x96" type="image/png" />
    <link rel="icon" href="../favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="../apple-touch-icon.png" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${esc(h1)}" />
    <meta property="og:description" content="${esc(ogBeschreibung)}" />
    <meta property="og:locale" content="de_DE" />
    <script type="module" src="/src/article.ts"></script>
  </head>
  <body>
    <!--rahmen:kopf-->

    <!-- Erzeugt von sites/humanmedizin/scripts/seite-fachrichtung.mjs aus data/raw/pvs-kbv-arztgruppen.csv – nicht von Hand ändern. -->
    <main class="wrap">
      <article>
        <nav class="brotkrumen" aria-label="Brotkrumen"><ol><li><a href="../">Humanmedizin in Zahlen</a></li><li><a href="praxisverwaltungssysteme-deutschland.html">Praxisverwaltungssysteme</a></li></ol></nav>
        <h1>${esc(h1)}</h1>
        <p class="lead">
          Welche Praxissoftware eine Praxis nutzt, hängt stark an der Fachrichtung. Die Kassenärztliche Bundesvereinigung
          (KBV) zählt Installationen auch je <a href="begriffe-praxis-it.html#arztgruppe">Arztgruppe</a>, mit den 20 größten
          Systemen jeder Gruppe. Ende 2025 führt <strong>CGM MEDISTAR</strong> in ${medistarVorn.length} der ${gross.length} Gruppen
          mit mindestens 1.000 Installationen. Andere Systeme führen in den Gruppen ${andereVorn.map((g) => `${esc(g.name)} (${esc(g.rs[0].system)})`).join(', ').replace(/, ([^,]*)$/, ' und $1')}.
        </p>
        <p class="meta">Stand ${new Date(STAND).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}, Datenstand der KBV 31.12.2025 (Q4/2025), Quelle abgerufen am ${ABRUF} · von <a href="../ueber-das-projekt.html">Thomas Freimoser</a></p>

        <nav class="meta" aria-label="Fachgruppen">Springen zu: ${nachGroesse.map((g) => `<a href="#${g.id}">${esc(g.name)}</a>`).join(' · ')} · <a href="#fragen">Häufige Fragen</a> · <a href="#methode">Quelle und Methode</a></nav>

        <h2 id="ueberblick">Platz 1 in jeder Fachgruppe</h2>
        <p>
          Die Tabelle zeigt alle ${gruppen.length} Arztgruppen der KBV, nach der Zahl der Installationen ihrer 20 größten Systeme.
          Zusammen sind das ${de(top20Gesamt)} der 116.954 Installationen der Gesamtliste; der Rest verteilt sich auf kleinere
          Systeme außerhalb der Top 20 einer Gruppe. Wie die Systeme insgesamt dastehen, zeigt die
          <a href="praxisverwaltungssysteme-deutschland.html">Übersicht der Praxisverwaltungssysteme</a>.
        </p>
        <div class="scroll"><table>
          <thead><tr><th>Arztgruppe</th><th class="num">Top 20 zusammen</th><th>Platz 1</th><th class="num">Anteil an den Top 20</th></tr></thead>
          <tbody>
${nachGroesse.map((g) => `            <tr><td><a href="#${g.id}">${esc(g.name)}</a></td><td class="num">${de(g.summe)}</td><td>${esc(g.rs[0].system)}${art(g.rs[0].system)}</td><td class="num">${pz(g.rs[0].n, g.summe)} %</td></tr>`).join('\n')}
          </tbody>
        </table></div>
        <p class="meta">Quelle: KBV, <a href="${QUELLE}" rel="noopener">TOP 20 Systeme je Fachgruppe</a>, Datenstand 31.12.2025, abgerufen am ${ABRUF}. Alle Werte als CSV: <a href="../tabellen/pvs-fachgruppen-2025.csv" download>pvs-fachgruppen-2025.csv</a>.</p>
${nachGroesse.map(abschnitt).join('\n')}

        <h2 id="fragen">Häufige Fragen</h2>
${FRAGEN.map((f) => `        <h3>${esc(f.frage)}</h3>\n        <p>${esc(f.antwort)}</p>`).join('\n')}
        <h3>Welche Praxissoftware nutzen Allgemeinmediziner?</h3>
        <p>medatixx mit ${de(G['Allgemeinmediziner'].rs[0].n)} Installationen knapp vor CGM MEDISTAR und TURBOMED. Wie sich das seit 2020 verschoben hat, steht im Artikel <a href="../beitrag/praxissoftware-allgemeinmediziner.html">Praxissoftware der Allgemeinmediziner</a>.</p>

        <h2 id="methode">Quelle und Methode</h2>
        <p>
          Grundlage ist der KBV-Bericht „TOP 20 Systeme je Fachgruppe“ mit dem Installationsbestand gemäß ADT-Abrechnungen
          zum 31.12.2025 und zum 30.09.2025. Gezählt wird, mit welchem System eine Praxis in einer Arztgruppe abrechnet,
          erkennbar an der <a href="begriffe-praxis-it.html#kbv-pruefnummer">Prüfnummer</a>. Das sind Installationen, keine
          Praxen: Eine Berufsausübungsgemeinschaft mit zwei Fachrichtungen kann in zwei Gruppen zählen, ein MVZ mit mehreren
          Betriebsstätten mehrfach. Systeme von Krankenhäusern und aus der Zahnmedizin sind gekennzeichnet; sie rechnen
          ambulante Leistungen von Klinikambulanzen und Klinik-MVZ ab. Die Seite bewertet keine Software und spricht keine
          Empfehlung aus. Was die Statistik misst und was nicht, erklärt
          <a href="../beitrag/pvs-statistik-kbv-methode.html">KBV-Installationsstatistik: Was sie zählt und was nicht</a>;
          alle Datensätze und Prüfungen stehen in der <a href="datenherkunft.html#fachgruppen">Datenherkunft</a>.
        </p>
        <p class="meta">Gegenproben: Psychotherapeuten-Summe der Top 20 gleich dem Einzelbericht (35.271); kein System hat
          über alle Gruppen mehr Installationen als in der Gesamtliste.</p>
      </article>
    </main>

    <!--rahmen:fuss-->
    <script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
  </body>
</html>
`

const csv = 'stichtag,fachgruppe,platz,system,anbieter,installationen_2025_12_31,installationen_2025_09_30\n' +
  nachGroesse.flatMap((g) => g.rs.map((r, i) => ['2025-12-31', g.kbv, i + 1, r.system, r.anbieter, r.n, r.v]
    .map((x) => (/[",]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x)).join(','))).join('\n') + '\n'

if (process.argv.includes('--pruefen')) {
  const alt = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '')
  const abweichend = [[ZIEL_HTML, html], [ZIEL_CSV, csv]].filter(([f, neu]) => alt(f) !== neu).map(([f]) => f)
  if (abweichend.length) { console.error(`Veraltet, neu erzeugen mit node ${path.join(H, 'scripts/seite-fachrichtung.mjs')}: ${abweichend.join(', ')}`); process.exit(1) }
  console.log('Seite „Praxissoftware nach Fachrichtung“ passt zu den Rohdaten.')
} else {
  fs.writeFileSync(ZIEL_HTML, html)
  fs.writeFileSync(ZIEL_CSV, csv)
  console.log(`${ZIEL_HTML} und ${ZIEL_CSV} geschrieben (${gruppen.length} Gruppen, ${FRAGEN.length + 1} Fragen).`)
}

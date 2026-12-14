// Erzeugt sites/humanmedizin/samples/data.ts aus den Rohdaten in sites/humanmedizin/data/raw/.
// Aufruf: npm run daten   (im Arbeitsordner der Humanmedizin bzw. mit SITE=humanmedizin)
//
// Jeder gerechnete Wert landet zusätzlich in data/raw/pvs-gerechnet.json, mit Methode – Regel „Gerechnetes markieren“
// (CLAUDE.md). Quellen und Fallstricke: sites/humanmedizin/recherche/pvs-kbv-historie.md.
import fs from 'node:fs'
import path from 'node:path'
import { stuetze, lit } from '../../../scripts/lib/reihen.mjs'
import { leseCsv } from '../../../scripts/lib/csv.mjs'

const RAW = path.resolve('sites/humanmedizin/data/raw')
const csv = (f) => leseCsv(path.join(RAW, f))

// ---------- KBV-Installationsstatistik ----------
// Hauptdatei plus, falls vorhanden, die Nachrecherche zu 1998–2012 (gleiches Format). Anbieterzeilen
// (system=__ANBIETER__:…) dienen nur als Beleg in der Recherche, nicht als Systemwert.
const LUECKEN = 'pvs-kbv-luecken-1998-2012.csv'
const ROH = [...csv('pvs-kbv-installationen.csv'), ...(fs.existsSync(path.join(RAW, LUECKEN)) ? csv(LUECKEN) : [])]
// Die Ärzte Zeitung nennt PSYPRAX für Mitte 2010 6.198 – gegen 8.219 (2009) und 8.777 (2011) sehr wahrscheinlich ein
// Übertragungsfehler (recherche, Nachtrag 2, Widerspruch 1). Nicht als Stütze verwenden.
const INST = ROH.filter((r) => !r.system.startsWith('__ANBIETER__') && !(r.system === 'psyprax' && r.stichtag === '2010-06-30'))

// Ende 2011 gibt es nur den KBV-Bericht nach Anbietern. Wo ein Anbieter nachweislich nur ein nennenswertes System hatte
// (Abgleich der Listen 1999/2000 und Mitte 2011, recherche Abschnitt 9 und Nachtrag 2), dient der Anbieterwert als
// Jahresendwert des Systems – als Annahme, in pvs-gerechnet.json markiert.
const EIN_PRODUKT = {
  'MEDISTAR Praxiscomputer GmbH': 'CGM MEDISTAR (BLACK PRO)', 'TURBOMED EDV GmbH': 'TURBOMED', 'DURIA eG': 'DURIA',
  'Mediamed Systec GmbH': 'S3-Win', 'Bitron GmbH': 'Med7', 'Softland GmbH': 'EL - Elaphe Longissima', 'Data-AL GmbH': 'Data-AL', promedico: 'easymed',
}
const ANNAHME = ROH.filter((r) => r.stichtag === '2011-12-31' && EIN_PRODUKT[r.system.replace('__ANBIETER__:', '')])
  .map((r) => ({ system: EIN_PRODUKT[r.system.replace('__ANBIETER__:', '')], jahr: 2011, wert: Number(r.installationen) }))
const ANTEIL = csv('pvs-kbv-anteile-2017-2020.csv')

// Zeitpunkt eines Stichtags als Kommazahl, gemessen in Jahresenden: 31.12.2016 = 2016, 30.09.2017 = 2016,75.
const zeitpunkt = (iso) => { const [j, m] = iso.split('-').map(Number); return j - 1 + m / 12 }
const jahre = (von, bis) => Array.from({ length: bis - von + 1 }, (_, i) => von + i)

/** Belegte Jahresendwerte (31.12.) eines Systems: {Jahr: Installationen}. */
const belegt = (system) => Object.fromEntries(INST.filter((r) => r.system === system && r.stichtag.endsWith('-12-31')).map((r) => [Number(r.stichtag.slice(0, 4)), Number(r.installationen)]))
/** Belege an anderen Stichtagen (Q1–Q3) eines Systems, nur aus Jahren ohne Jahresendwert: {Zeitpunkt: Installationen}. */
const unterjaehrig = (system) => {
  const q4 = belegt(system)
  return Object.fromEntries(INST.filter((r) => r.system === system && !r.stichtag.endsWith('-12-31') && q4[Number(r.stichtag.slice(0, 4))] == null)
    .map((r) => [zeitpunkt(r.stichtag), Number(r.installationen)]))
}
const SUMME = belegt('__SUMME__')

// 2017–2020 hat die KBV nur Anteile in Prozent veröffentlicht (Q3/2017, Q3/2020). Installationen = Anteil × Gesamtzahl,
// die Gesamtzahl linear zwischen Q4/2016 und Q4/2021. Die Stützpunkte liegen auf ihrem echten Zeitpunkt (2016,75 und
// 2019,75); die Jahresenden 2017–2020 entstehen linear zwischen den Nachbarn.
const summeBei = (t) => stuetze({ 2016: SUMME[2016], 2021: SUMME[2021] }, t)

// Vor dem Markteintritt ist 0 ein Beleg, keine Lücke – nur wo Eintritt bzw. Zulassung belegt sind (recherche, Abschnitt 8):
// tomedo KBV-Zertifizierung Mitte 2013, medatixx (Produkt) „seit 2014 auf dem Markt“, T2med Markteinführung 2015.
// easymed steht ab 2023 nicht mehr in der vollständigen KBV-Liste (promedico 2018 in medatixx verschmolzen), PDE-TOP
// (MCS Pie Data, 2007: 987) ab 2013 nicht mehr (geprüft im Bericht Stand 31.12.2014, der auch Systeme mit 8 Installationen führt).
const NULL_VOR = { tomedo: 2013, medatixx: 2014, T2med: 2015 }
const NULL_AB = { easymed: 2023, 'PDE-TOP': 2013 }

const NAMEN = {
  'CGM MEDISTAR (BLACK PRO)': 'CGM MEDISTAR', TURBOMED: 'CGM TURBOMED', ALBIS: 'CGM ALBIS', 'CGM M1 PRO (ehem. CompuMED M1)': 'CGM M1 PRO',
  'DATA VITAL': 'CGM DATA VITAL', 'x.isynet (ehem. MCS-ISYNET)': 'x.isynet', 'x.concept (ehem. DOCconcept)': 'x.concept',
  'x.comfort (ehem. DOCcomfort)': 'x.comfort', 'EL - Elaphe Longissima': 'EL', 'ETERNO Cloud (ehem. inSuite)': 'ETERNO Cloud',
  'SAP Ambulatory Care Management': 'SAP', 'CGM MEDICO (ehem. MEDICO WIPS)': 'CGM MEDICO', IMedOne: 'iMedOne',
}
const kurz = (s) => NAMEN[s] ?? s

/**
 * Baut eine lückenlose Tabelle Jahr × System für die ärztlichen Systeme (Klasse „arzt“; Psychotherapie- und
 * Krankenhaussysteme bleiben draußen, recherche Abschnitt 6). Aufgenommen ist, wer im Zeitraum an einem Jahresende
 * mindestens einmal `mindestens` Installationen hatte. Jede Zelle ohne Jahresendbeleg ist gerechnet und landet mit
 * Methode in `gerechnet`.
 *
 * `unterjaehrigNutzen`: Belege aus Q1–Q3 als Stützpunkte (für Jahre ohne Jahresendwert). Für den ersten Datensatz aus,
 * damit seine veröffentlichten Werte gleich bleiben.
 */
function baue({ von, bis, mindestens = 500, unterjaehrigNutzen = false, systeme: auswahl = null }) {
  const JAHRE = jahre(von, bis)
  const gerechnet = []
  // `auswahl`: feste Systemliste in dieser Reihenfolge, unabhängig von Klasse und Mindestgröße (z. B. Psychotherapie).
  const systeme = auswahl ?? [...new Set(INST.filter((r) => r.klasse === 'arzt').map((r) => r.system))]
    .filter((s) => INST.some((r) => r.system === s && r.stichtag.endsWith('-12-31') && Number(r.stichtag.slice(0, 4)) >= von && Number(r.installationen) >= mindestens))
  const reihe = (system) => {
    const b = belegt(system)
    for (const j of JAHRE) {
      if (NULL_VOR[kurz(system)] && j < NULL_VOR[kurz(system)] && b[j] == null) b[j] = 0
      if (NULL_AB[kurz(system)] && j >= NULL_AB[kurz(system)] && b[j] == null) b[j] = 0
    }
    const annahmen = unterjaehrigNutzen ? ANNAHME.filter((x) => x.system === system && b[x.jahr] == null && x.jahr >= von) : []
    for (const x of annahmen) {
      b[x.jahr] = x.wert
      gerechnet.push({ jahr: x.jahr, system: kurz(system), wert: x.wert, methode: 'KBV-Anbieterwert 31.12.2011 übernommen (Annahme: Anbieter hatte nur dieses System)' })
    }
    const punkte = { ...b, ...(unterjaehrigNutzen ? unterjaehrig(system) : {}) }
    for (const a of ANTEIL.filter((r) => r.system === system)) punkte[zeitpunkt(a.stichtag)] = Number(a.anteil_prozent) / 100 * summeBei(zeitpunkt(a.stichtag))
    const belegJahre = Object.keys(punkte).map(Number).sort((x, y) => x - y)
    return JAHRE.map((j) => {
      if (b[j] != null) return b[j]
      const v = Math.round(stuetze(punkte, j) ?? 0)
      const vor = belegJahre.filter((x) => x < j).at(-1), nach = belegJahre.find((x) => x > j)
      const mitAnteil = ANTEIL.some((r) => r.system === system)
      const methode = j > 2016 && j < 2021 && vor >= 2016 && nach <= 2021
        ? (mitAnteil ? 'linear zwischen Q4/2016, Q3/2017 (KBV-Anteil × Summe), Q3/2020 (KBV-Anteil × Summe) und Q4/2021' : 'linear zwischen Q4/2016 und Q4/2021 (KBV hat keinen Anteil veröffentlicht)')
        : vor == null ? `erster Beleg (${nach}) gehalten` : nach == null ? `letzter Beleg (${vor}) gehalten` : `linear zwischen den Belegen ${vor} und ${nach}`
      gerechnet.push({ jahr: j, system: kurz(system), wert: v, methode })
      return v
    })
  }
  const spalten = systeme.map((s) => [kurz(s), reihe(s), s])
  return {
    systeme, spalten, gerechnet,
    tabelle: { headers: ['Jahr', ...spalten.map(([n]) => n)], rows: JAHRE.map((j, i) => [String(j), ...spalten.map(([, w]) => w[i])]) },
  }
}

// ---------- Datensatz 1: Systeme in Arztpraxen 2013–2025 ----------
// Ab 2013 gibt es wieder vollständige Listen aller Systeme; 2008–2012 fehlen sie fast ganz (recherche, Abschnitt 4).
const VON = 2013, BIS = 2025
const JAHRE = jahre(VON, BIS)
const D1 = baue({ von: VON, bis: BIS })
const PVS_ARZT = D1.tabelle
const ARZT = D1.systeme
const spalten = D1.spalten

// ---------- Datensatz 3: Systeme in Arztpraxen seit 2007 ----------
// Zweite Auswertung auf Wunsch des Nutzers (21.10.2026): derselbe Aufbau ab 2007, im Video mit 20 Zeilen. 2007 ist das
// erste Jahr mit vollständiger KBV-Liste; davor fehlen 2001–2004 und 2006 ganz (recherche, Nachtrag 2), darum ab 2007
// und nicht ab 2000 (Entscheidung des Nutzers). Stützen in den Lücken: Mitte 2009 (Top 20, Dissertation Kersting,
// Stichtag unsicher), 2010 (Top 5), Mitte 2011 (Top 7), Ende 2011 (Anbieterwerte, siehe EIN_PRODUKT).
const D3 = baue({ von: 2007, bis: BIS, unterjaehrigNutzen: true })
const PVS_ARZT_2007 = D3.tabelle

// ---------- Datensatz 2: Hersteller ----------
// Eigentümer am Stichtag (Spalte hersteller der Rohdatei). Drei Linien: CGM, medatixx und die drei Herausforderer, die
// seit 2013 am stärksten gewachsen sind. Gezählt werden die Systeme aus Datensatz 1 (Klasse „arzt“, ab 2013 mindestens
// einmal 500 Installationen); Kleinstsysteme unter 500 Installationen fehlen.
const herstellerAm = (system, j) => INST.find((r) => r.system === system && r.stichtag === `${j}-12-31`)?.hersteller ?? ''
const GRUPPEN = [
  ['CompuGroup Medical', (h) => /^CompuGroup Medical$/.test(h)],
  ['medatixx (Hersteller)', (h) => /^medatixx$/.test(h)],
  ['Herausforderer', (h) => /^(INDAMED|Zollsoft|T2med)$/.test(h)],
]
// Dieselben Systeme wie im Datensatz 1, damit die Summen zu den Balken passen.
const reihenAlle = Object.fromEntries(spalten.map(([, w], i) => [ARZT[i], w]))
// Hersteller für gerechnete Jahre: der des letzten belegten Jahres davor (Eigentümerwechsel 2017–2020 gibt es bei diesen nicht).
const herstellerJahr = (s, j) => { for (let k = j; k >= VON; k--) { const h = herstellerAm(s, k); if (h) return h } return herstellerAm(s, BIS) }
const PVS_HERSTELLER = {
  headers: ['Jahr', ...GRUPPEN.map(([n]) => n)],
  rows: JAHRE.map((j, i) => [String(j), ...GRUPPEN.map(([, passt]) => ARZT.filter((s) => passt(herstellerJahr(s, j))).reduce((a, s) => a + reihenAlle[s][i], 0))]),
}

// ---------- Datensatz 4: Psychotherapie-Software gegen MEDISTAR (Post 3) ----------
// Eine Aussage: Seit Ende 2023 ist das meistinstallierte System der KBV-Statistik keine Arztsoftware mehr. Vier Linien:
// das größte Arztsystem und die drei größten Systeme, deren Installationen zu 94–97 Prozent in der Arztgruppe
// Psychotherapeuten liegen (recherche Abschnitt 6). 2017–2020 wie in Datensatz 1 aus KBV-Anteilen gerechnet.
const D4 = baue({ von: 2013, bis: 2025, systeme: ['CGM MEDISTAR (BLACK PRO)', 'Elefant', 'psyprax', 'Epikur'] })
const PVS_PSYCHO = D4.tabelle

// ---------- Datensatz 5: Aufsteiger (Post 4) ----------
// Die vier Systeme außerhalb von CGM und medatixx, die seit 2013 am stärksten gewachsen sind.
const D5 = baue({ von: 2013, bis: 2025, systeme: ['Medical Office', 'tomedo', 'T2med', 'ETERNO Cloud (ehem. inSuite)'] })
const PVS_AUFSTEIGER = D5.tabelle

// ---------- Datensatz 6: Krankenhaussysteme in der ambulanten Abrechnung (Post 9) ----------
// Klasse „kis“ (recherche Abschnitt 7): Klinikambulanzen und Klinik-MVZ rechnen ambulant mit dem KIS ab.
const D6 = baue({ von: 2013, bis: 2025, systeme: ['ORBIS', 'SAP Ambulatory Care Management', 'CGM MEDICO (ehem. MEDICO WIPS)', 'IMedOne'] })
const PVS_KIS = D6.tabelle

// ---------- Datensatz 7: Gewinner und Verlierer seit Ende 2021 (Post 5) ----------
// Veränderung der Installationen gegenüber Ende 2021, je Jahresende 2021–2025 – nur belegte Jahresendwerte, die
// Differenz ist die einzige Rechnung. Je die zwei größten Gewinner und Verlierer 2021–2025 (über alle Systeme).
// Es sind Salden, keine Wechselströme: Wer von wem zu wem wechselt, sagt die KBV nicht.
const SALDO_SYSTEME = ['medatixx', 'tomedo', 'CGM MEDISTAR (BLACK PRO)', 'TURBOMED']
const q4 = (s, j) => Number(INST.find((r) => r.system === s && r.stichtag === `${j}-12-31`)?.installationen)
const PVS_SALDO = {
  headers: ['Jahr', ...SALDO_SYSTEME.map(kurz)],
  rows: [2021, 2022, 2023, 2024, 2025].map((j) => [String(j), ...SALDO_SYSTEME.map((s) => q4(s, j) - q4(s, 2021))]),
}
{
  // Auswahl gegen die Daten prüfen: Es müssen wirklich die zwei größten Gewinner und Verlierer sein.
  const alle = [...new Set(INST.filter((r) => r.stichtag === '2025-12-31' && r.system !== '__SUMME__').map((r) => r.system))]
    .map((s) => [s, q4(s, 2025) - q4(s, 2021)]).filter(([, d]) => Number.isFinite(d)).sort((x, y) => y[1] - x[1])
  const erwartet = [alle[0][0], alle[1][0], alle.at(-2)[0], alle.at(-1)[0]].sort().join('|')
  if (erwartet !== [...SALDO_SYSTEME].sort().join('|')) throw new Error(`pvs-saldo: größte Gewinner/Verlierer sind jetzt ${erwartet}`)
  for (const row of PVS_SALDO.rows) for (const v of row.slice(1)) if (!Number.isFinite(v)) throw new Error('pvs-saldo: fehlender Jahresendwert')
}

// ---------- TI-Nutzung und PraxisBarometer (Posts 6, 7) ----------
// Quellen und Definitionen: recherche/schnittstellen.md. In der Rohdatei stehen nur belegte Werte.
const TI = csv('ti-nutzung.csv')
const istMonatsende = (iso) => { const [j, m, t] = iso.split('-').map(Number); return t === new Date(Date.UTC(j, m, 0)).getUTCDate() }
// eArztbriefe je Monat: Differenz zweier Monatsendstände des kumulierten Zählers der gematik (gerechnet). Die gematik
// meldet den Stand um 0 Uhr UTC des Stichtags; ein „Monat“ reicht deshalb vom Vortag des Monatsletzten bis zum Vortag
// des nächsten – ein Tag Versatz, für Monatssummen unerheblich, in der Dateninfo genannt.
const kum = TI.filter((r) => r.reihe === 'kim_earztbriefe_kumuliert' && istMonatsende(r.stichtag)).sort((x, y) => x.stichtag.localeCompare(y.stichtag))
const EARZTBRIEF_MONAT = {
  headers: ['Monat', 'eArztbriefe über KIM'],
  rows: kum.slice(1).map((r, i) => [r.stichtag.slice(0, 7), Number(r.wert) - Number(kum[i].wert)]),
}
for (let i = 1; i < kum.length; i++) {
  const [vj, vm] = kum[i - 1].stichtag.split('-').map(Number), [j, m] = kum[i].stichtag.split('-').map(Number)
  if ((j - vj) * 12 + m - vm !== 1) throw new Error(`ti-nutzung: Monatsende fehlt zwischen ${kum[i - 1].stichtag} und ${kum[i].stichtag}`)
}
// E-Rezepte je Monat: wie die eArztbriefe aus dem kumulierten Zähler der gematik (eingelöste E-Rezepte, Stand 0 Uhr UTC),
// nur volle Monate. Zweitquelle für die Größenordnung: ABDA, Zahlen Daten Fakten 2026 (582 Mio. im Jahr 2025).
const kumRez = TI.filter((r) => r.reihe === 'erezepte_eingeloest_kumuliert' && istMonatsende(r.stichtag)).sort((x, y) => x.stichtag.localeCompare(y.stichtag))
const EREZEPT_MONAT = {
  headers: ['Monat', 'E-Rezepte eingelöst'],
  rows: kumRez.slice(1).map((r, i) => [r.stichtag.slice(0, 7), Number(r.wert) - Number(kumRez[i].wert)]),
}
for (let i = 1; i < kumRez.length; i++) {
  const [vj, vm] = kumRez[i - 1].stichtag.split('-').map(Number), [j, m] = kumRez[i].stichtag.split('-').map(Number)
  if ((j - vj) * 12 + m - vm !== 1) throw new Error(`ti-nutzung: Monatsende E-Rezept fehlt zwischen ${kumRez[i - 1].stichtag} und ${kumRez[i].stichtag}`)
}
// eAU je Monat: an die Krankenkassen per KIM gesendete Arbeitsunfähigkeitsbescheinigungen, Monatsdifferenzen des
// kumulierten gematik-Zählers (gerechnet), nur volle Monate.
const kumEau = TI.filter((r) => r.reihe === 'kim_eau_an_kassen_kumuliert' && istMonatsende(r.stichtag)).sort((x, y) => x.stichtag.localeCompare(y.stichtag))
const EAU_MONAT = {
  headers: ['Monat', 'eAU'],
  rows: kumEau.slice(1).map((r, i) => [r.stichtag.slice(0, 7), Number(r.wert) - Number(kumEau[i].wert)]),
}
for (let i = 1; i < kumEau.length; i++) {
  const [vj, vm] = kumEau[i - 1].stichtag.split('-').map(Number), [j, m] = kumEau[i].stichtag.split('-').map(Number)
  if ((j - vj) * 12 + m - vm !== 1) throw new Error(`ti-nutzung: Monatsende eAU fehlt zwischen ${kumEau[i - 1].stichtag} und ${kumEau[i].stichtag}`)
}
// KIM-Nutzung laut TI-Atlas (gematik-Befragung, gewichtet): Anteil der Einrichtungen, die KIM mindestens einmal genutzt
// haben, Umfragejahre 2021–2026. Alle Werte belegt. Zweitquelle im Text: PraxisBarometer („KIM als Kommunikationsweg“).
const ta = (reihe) => Object.fromEntries(TI.filter((r) => r.reihe === reihe).map((r) => [r.stichtag.slice(0, 4), Number(r.wert)]))
const kimArzt = ta('tiatlas_kim_mind_einmal_genutzt_arztpraxen'), kimPsy = ta('tiatlas_kim_mind_einmal_genutzt_psychotherapiepraxen')
const KIM_NUTZUNG = {
  headers: ['Jahr', 'Arztpraxen', 'Psychotherapeutische Praxen'],
  rows: Array.from({ length: 6 }, (_, i) => String(2021 + i)).map((j) => [j, kimArzt[j], kimPsy[j]]),
}
for (const r of KIM_NUTZUNG.rows) if (r.slice(1).some((v) => !Number.isFinite(v))) throw new Error(`kim-nutzung: Wert fehlt ${r}`)
// ePA-Nutzung laut TI-Atlas, Arzt- gegen Psychotherapiepraxen, 2021–2026. Zweitquelle im Text: PraxisBarometer 2025 (KBV).
const epaArzt = ta('tiatlas_epa_mind_einmal_genutzt_arztpraxen'), epaPsy = ta('tiatlas_epa_mind_einmal_genutzt_psychotherapiepraxen')
const EPA_NUTZUNG = {
  headers: ['Jahr', 'Arztpraxen', 'Psychotherapeutische Praxen'],
  rows: Array.from({ length: 6 }, (_, i) => String(2021 + i)).map((j) => [j, epaArzt[j], epaPsy[j]]),
}
for (const r of EPA_NUTZUNG.rows) if (r.slice(1).some((v) => !Number.isFinite(v))) throw new Error(`epa-nutzung: Wert fehlt ${r}`)
// PraxisBarometer Digitalisierung (KBV/IGES): Anteil der Arztpraxen, die Labordaten digital empfangen bzw. senden.
// Ab 2024 lautet die Antwort „Labordaten (inkl. Labordatenaufträgen und -ergebnissen)“ – Formulierungsbruch.
const pb = (reihe) => Object.fromEntries(TI.filter((r) => r.reihe === reihe).map((r) => [r.stichtag.slice(0, 4), Number(r.wert)]))
const empfang = pb('pb_labordaten_digital_empfang_arztpraxen'), versand = pb('pb_labordaten_digital_versand_arztpraxen')
const LABORDATEN_PB = {
  headers: ['Jahr', 'Digital empfangen', 'Digital gesendet'],
  rows: Object.keys(empfang).sort().map((j) => [j, empfang[j], versand[j]]),
}
// Arztbriefe digital empfangen bzw. versendet (PraxisBarometer, Arztpraxen ohne PT, jeder digitale Kanal ohne Fax), 2018–2026.
const briefE = pb('pb_arztbrief_digital_empfang_arztpraxen'), briefV = pb('pb_arztbrief_digital_versand_arztpraxen')
const ARZTBRIEF_PB = {
  headers: ['Jahr', 'Arztbriefe digital empfangen', 'Arztbriefe digital versendet'],
  rows: Object.keys(briefE).sort().map((j) => [j, briefE[j], briefV[j]]),
}
if (ARZTBRIEF_PB.rows.map((r) => r[0]).join() !== '2018,2019,2020,2021,2022,2023,2024,2025,2026' || ARZTBRIEF_PB.rows.some((r) => !Number.isFinite(r[2]))) throw new Error('arztbrief-praxisbarometer: Jahre fehlen')

// ---------- MVZ und Praxisformen (Post 8) ----------
// Quellen und Definitionen: recherche/mvz.md. MVZ-Statistik (KBV) und Bundesarztregister weichen bei Personen bis
// 2 Prozent ab – deshalb zwei getrennte Datensätze, nie in einer Grafik gemischt.
const MV = csv('mvz.csv')
const mv = (j, r) => { const x = MV.find((z) => z.stichtag === `${j}-12-31` && z.reihe === r); return x ? Number(x.wert) : null }
// Ärztinnen und Ärzte nach Praxisform, ohne psychologische Psychotherapeutinnen und -therapeuten (Bundesarztregister).
// 2016–2025: Personen der Praxisform minus Psychotherapeuten der Praxisform (KBV-Datenportal, gerechnet).
// 2015: Summe der ärztlichen Spalten aus Tabelle 5 der Registerstatistik (gerechnet; Methode an 2025 geprüft).
const t5 = (j, teil) => MV.filter((z) => z.stichtag === `${j}-12-31` && z.reihe.startsWith(`bar_t5_aerztlich_${teil}_`)).reduce((x, z) => x + Number(z.wert), 0)
const PRAXISFORMEN = [['Einzelpraxis', 'einzelpraxis', 'ep'], ['Gemeinschaftspraxis', 'bag', 'bag'], ['MVZ und Einrichtungen', 'mvz_einrichtung', 'einrichtung']]
const AERZTE_PRAXISFORM = {
  headers: ['Jahr', ...PRAXISFORMEN.map(([n]) => n)],
  rows: Array.from({ length: 11 }, (_, i) => 2015 + i).map((j) => [String(j), ...PRAXISFORMEN.map(([, portal, tab]) => {
    const p = mv(j, `bar_personen_${portal}`), q = mv(j, `bar_psych_psychotherapeuten_${portal}`)
    return p != null && q != null ? p - q : t5(j, tab)
  })]),
}
{
  // Gegenprobe: Wo beide Wege möglich sind (2025), müssen sie übereinstimmen; Tabelle der Recherche 2015/2025.
  const r25 = AERZTE_PRAXISFORM.rows.at(-1).slice(1), t25 = PRAXISFORMEN.map(([, , tab]) => t5(2025, tab))
  if (r25.join() !== t25.join()) throw new Error(`aerzte-praxisform 2025: Portal ${r25} ≠ Tabelle 5 ${t25}`)
  if (AERZTE_PRAXISFORM.rows[0].slice(1).join() !== '69860,51679,13826') throw new Error(`aerzte-praxisform 2015: ${AERZTE_PRAXISFORM.rows[0]}`)
  for (const r of AERZTE_PRAXISFORM.rows) if (r.slice(1).some((v) => !(v > 0))) throw new Error(`aerzte-praxisform: Wert fehlt ${r}`)
}
// MVZ gesamt und mit Krankenhaus als Träger, 2004–2025 (KBV-MVZ-Statistik, alle Jahre belegt).
const MVZ_ANZAHL = {
  headers: ['Jahr', 'MVZ gesamt', 'davon Krankenhaus als Träger'],
  rows: Array.from({ length: 22 }, (_, i) => 2004 + i).map((j) => [String(j), mv(j, 'mvz_anzahl'), mv(j, 'mvz_krankenhaus_mvz')]),
}
for (const r of MVZ_ANZAHL.rows) if (r.slice(1).some((v) => v == null)) throw new Error(`mvz-anzahl: Wert fehlt ${r}`)
// Ärztinnen, Ärzte und Psychotherapeuten in MVZ nach Status, 2004–2025 (MVZ-Statistik, alle Jahre belegt).
const MVZ_STATUS = {
  headers: ['Jahr', 'Angestellt', 'Mit eigener Zulassung'],
  rows: Array.from({ length: 22 }, (_, i) => 2004 + i).map((j) => [String(j), mv(j, 'mvz_aerzte_angestellt'), mv(j, 'mvz_aerzte_vertragsaerzte')]),
}
for (const r of MVZ_STATUS.rows) if (r.slice(1).some((v) => v == null)) throw new Error(`mvz-status: Wert fehlt ${r}`)
// MVZ nach Grundtyp (nur Angestellte, gemischt, nur Vertragsärzte), 2006–2025, MVZ-Statistik, alle Jahre belegt. Erst ab 2006:
// 2004/2005 fehlen in der Summe der Typen bis zu 13 Prozent der MVZ (recherche/mvz.md, Abschnitt 6).
const MVZ_TYPEN = {
  headers: ['Jahr', 'Nur Angestellte', 'Gemischt', 'Nur Vertragsärzte'],
  rows: Array.from({ length: 20 }, (_, i) => 2006 + i).map((j) => [String(j), mv(j, 'mvz_typ_nur_angestellte'), mv(j, 'mvz_typ_gemischt'), mv(j, 'mvz_typ_nur_vertragsaerzte')]),
}
for (const r of MVZ_TYPEN.rows) if (r.slice(1).some((v) => v == null)) throw new Error(`mvz-typen: Wert fehlt ${r}`)
// Einzelpraxen nach Versorgungsbereich, 2015–2025 (Bundesarztregister). 2015–2024 aus dem KBV-Datenportal; 2025 dort noch
// nicht, deshalb aus Tabelle 5 der Registerstatistik summiert (Inhaber mit und ohne angestellte Ärzte; hausärztlich =
// Hausärzte ohne Kinderärzte plus Kinder- und Jugendmedizin, fachärztlich = ärztlich minus hausärztlich) – gerechnet.
const t5ep = (j, a, b) => mv(j, a) + mv(j, b)
const ep25 = {
  haus: t5ep(2025, 'bar_t5_hausaerzte_ohne_kinder_ep_zulassung_mit_angestellten', 'bar_t5_hausaerzte_ohne_kinder_ep_zulassung_ohne_angestellte') + t5ep(2025, 'bar_t5_kinder_jugendmedizin_ep_zulassung_mit_angestellten', 'bar_t5_kinder_jugendmedizin_ep_zulassung_ohne_angestellte'),
  aerztlich: t5ep(2025, 'bar_t5_aerztlich_ep_zulassung_mit_angestellten', 'bar_t5_aerztlich_ep_zulassung_ohne_angestellte'),
  psych: t5ep(2025, 'bar_t5_psychotherapeutisch_ep_zulassung_mit_angestellten', 'bar_t5_psychotherapeutisch_ep_zulassung_ohne_angestellte'),
}
// Gegenprobe 2015: Tabelle 5 und Datenportal müssen gleich sein.
if (t5ep(2015, 'bar_t5_aerztlich_ep_zulassung_mit_angestellten', 'bar_t5_aerztlich_ep_zulassung_ohne_angestellte') !== mv(2015, 'praxen_ep_hausaerztlich') + mv(2015, 'praxen_ep_fachaerztlich')) throw new Error('einzelpraxen: Tabelle 5 und Datenportal 2015 weichen ab (ärztlich)')
if (t5ep(2015, 'bar_t5_psychotherapeutisch_ep_zulassung_mit_angestellten', 'bar_t5_psychotherapeutisch_ep_zulassung_ohne_angestellte') !== mv(2015, 'praxen_ep_psychotherapeutisch')) throw new Error('einzelpraxen: Tabelle 5 und Datenportal 2015 weichen ab (psychotherapeutisch)')
const EINZELPRAXEN = {
  headers: ['Jahr', 'Hausärztlich', 'Fachärztlich', 'Psychotherapeutisch'],
  rows: Array.from({ length: 11 }, (_, i) => 2015 + i).map((j) => j < 2025
    ? [String(j), mv(j, 'praxen_ep_hausaerztlich'), mv(j, 'praxen_ep_fachaerztlich'), mv(j, 'praxen_ep_psychotherapeutisch')]
    : [String(j), ep25.haus, ep25.aerztlich - ep25.haus, ep25.psych]),
}
for (const r of EINZELPRAXEN.rows) if (r.slice(1).some((v) => !(v > 0))) throw new Error(`einzelpraxen: Wert fehlt ${r}`)

// ---------- Labormedizin (Post 11) ----------
// Bundesarztregister, Fachgruppe Laboratoriumsmedizin einschließlich Mikrobiologie, 2013–2025 (recherche/labor.md).
// Alle Werte belegt, nichts gerechnet. BÄK-Ärztestatistik nur als Zweitquelle im Text (Bruch 2021/2022).
const LAB = csv('labor.csv')
const lab = (j, r) => { const x = LAB.find((z) => z.stichtag === `${j}-12-31` && z.reihe === r); return x ? Number(x.wert) : null }
const LABOR_AERZTE = {
  headers: ['Jahr', 'Angestellt', 'Mit Zulassung'],
  rows: Array.from({ length: 13 }, (_, i) => 2013 + i).map((j) => [String(j), lab(j, 'bar_labor_angestellt_einrichtungen'), lab(j, 'bar_labor_zulassung')]),
}
for (const r of LABOR_AERZTE.rows) if (r.slice(1).some((v) => v == null)) throw new Error(`labor-aerzte: Wert fehlt ${r}`)
// GKV-Honorarumsatz der Laboratoriumsmedizin je Quartal (KBV-Honorarbericht, Bund), 1/2013–3/2024, in Mio. Euro gerundet.
// Alle Quartale belegt; 4/2024 fehlt in der Quelle, deshalb endet die Reihe mit 3/2024.
const hbQ = LAB.filter((x) => x.reihe === 'hb_labor_honorarumsatz').sort((a, b) => a.stichtag.localeCompare(b.stichtag))
const LABOR_HONORAR = {
  headers: ['Quartal', 'Laborhonorar'],
  rows: hbQ.map((x) => { const [j, m] = x.stichtag.split('-').map(Number); return [`${j}-Q${Math.ceil(m / 3)}`, Math.round(Number(x.wert) / 1e5) / 10] }),
}
for (let i = 1; i < hbQ.length; i++) {
  const [vj, vm] = hbQ[i - 1].stichtag.split('-').map(Number), [j, m] = hbQ[i].stichtag.split('-').map(Number)
  if ((j - vj) * 12 + m - vm !== 3) throw new Error(`labor-honorar: Quartal fehlt zwischen ${hbQ[i - 1].stichtag} und ${hbQ[i].stichtag}`)
}

// ---------- Allgemeinmediziner (Post 12) ----------
// KBV-Berichte je Arztgruppe, Fachgruppe Allgemeinmediziner (Top 20), Quartale aus archivierten Berichten
// (recherche/pvs-arztgruppen.md). Jahresenden 2020, 2021, 2024, 2025 belegt; Q4/2022 und Q4/2023 fehlen und werden linear
// zwischen den nächsten belegten Quartalen gerechnet (Q1/2022–Q1/2023 bzw. Q3/2023–Q4/2024), markiert in pvs-gerechnet.json.
// Zeitreihe einer Arztgruppe aus archivierten KBV-Berichten je Arztgruppe (Rohdatei mit stichtag, kbv_id, installationen).
// Jahresenden belegt, wo ein Bericht sie nennt; sonst linear zwischen den nächsten belegten Quartalen, mit Methode.
const tag = (st) => Date.parse(st) / 864e5
function arztgruppenReihe(datei, gruppe, id, systeme, von, bis) {
  // Eine Datei kann mehrere Arztgruppen enthalten (pvs-kbv-fachaerzte.csv); nur die eigene zählt.
  const R = csv(datei).filter((x) => x.fachgruppe === gruppe), gerechnet = []
  if (!R.length) throw new Error(`${id}: keine Zeilen für ${gruppe} in ${datei}`)
  const wert = (k, st) => { const r = R.find((x) => x.kbv_id === k && x.stichtag === st); return r ? Number(r.installationen) : null }
  const jahr = (k, name, j) => {
    const st = `${j}-12-31`, belegt = wert(k, st)
    if (belegt != null) return belegt
    const stuetzen = R.filter((x) => x.kbv_id === k).map((x) => x.stichtag).sort()
    const vor = stuetzen.filter((x) => x < st).at(-1), nach = stuetzen.find((x) => x > st)
    if (!vor || !nach) throw new Error(`${id}: ${name} ${j} ohne Stützstellen`)
    const v = Math.round(wert(k, vor) + (wert(k, nach) - wert(k, vor)) * (tag(st) - tag(vor)) / (tag(nach) - tag(vor)))
    gerechnet.push({ jahr: j, system: name, wert: v, methode: `linear zwischen ${vor} (${wert(k, vor)}) und ${nach} (${wert(k, nach)}), KBV-Bericht Arztgruppe ${gruppe}` })
    return v
  }
  const tabelle = {
    headers: ['Jahr', ...systeme.map(([, n]) => n)],
    rows: Array.from({ length: bis - von + 1 }, (_, i) => von + i).map((j) => [String(j), ...systeme.map(([k, n]) => jahr(k, n, j))]),
  }
  return { tabelle, gerechnet }
}
// Die zehn größten Systeme Ende 2025 außer kleinen Regionalsystemen; Namen wie in pvs-installationen (Herstellerfarben).
const AM_REIHE = arztgruppenReihe('pvs-kbv-allgemeinmediziner.csv', 'Allgemeinmediziner', 'pvs-allgemeinmediziner',
  [['462', 'medatixx'], ['280', 'CGM MEDISTAR'], ['112', 'CGM TURBOMED'], ['498', 'T2med'], ['210', 'Medical Office'], ['216', 'x.isynet'], ['243', 'x.concept'], ['203', 'CGM ALBIS'], ['244', 'QUINCY WIN'], ['457', 'tomedo']], 2020, 2025)
const PVS_ALLGEMEIN = AM_REIHE.tabelle, amGerechnet = AM_REIHE.gerechnet
// Internisten (hausärztlich und fachärztlich tätig): die acht größten Systeme Ende 2025 ohne tomedo, das Ende 2020 nicht
// unter den Top 20 der Gruppe stand (sonst ein leeres Jahr).
const INT_REIHE = arztgruppenReihe('pvs-kbv-internisten.csv', 'Internisten', 'pvs-internisten',
  [['280', 'CGM MEDISTAR'], ['216', 'x.isynet'], ['112', 'CGM TURBOMED'], ['462', 'medatixx'], ['210', 'Medical Office'], ['498', 'T2med'], ['203', 'CGM ALBIS'], ['243', 'x.concept']], 2020, 2025)
const PVS_INTERNISTEN = INT_REIHE.tabelle
// Fachärzte (archivierte KBV-Berichte je Arztgruppe, data/raw/pvs-kbv-fachaerzte.csv): die acht größten Arztsysteme
// Ende 2025, die an jedem Stichtag unter den Top 20 der Gruppe stehen. Krankenhaussysteme (ORBIS, SAP, CGM MEDICO,
// iMedOne) getrennt: Sie rechnen Klinikambulanzen ab und stünden sonst zwischen der Praxissoftware.
const FA_REIHE = arztgruppenReihe('pvs-kbv-fachaerzte.csv', 'Frauenärzte', 'pvs-frauenaerzte',
  [['280', 'CGM MEDISTAR'], ['112', 'CGM TURBOMED'], ['216', 'x.isynet'], ['462', 'medatixx'], ['457', 'tomedo'], ['210', 'Medical Office'], ['203', 'CGM ALBIS'], ['243', 'x.concept']], 2021, 2025)
const KI_REIHE = arztgruppenReihe('pvs-kbv-fachaerzte.csv', 'Kinderärzte', 'pvs-kinderaerzte',
  [['280', 'CGM MEDISTAR'], ['210', 'Medical Office'], ['112', 'CGM TURBOMED'], ['462', 'medatixx'], ['243', 'x.concept'], ['216', 'x.isynet'], ['498', 'T2med'], ['457', 'tomedo']], 2020, 2025)
const OR_REIHE = arztgruppenReihe('pvs-kbv-fachaerzte.csv', 'Orthopäden', 'pvs-orthopaeden',
  [['280', 'CGM MEDISTAR'], ['216', 'x.isynet'], ['210', 'Medical Office'], ['457', 'tomedo'], ['462', 'medatixx'], ['112', 'CGM TURBOMED'], ['243', 'x.concept'], ['252', 'CGM M1 PRO']], 2020, 2025)
// Augenärzte als Linien: die vier größten Systeme Ende 2025; FIDUS überholt CGM MEDISTAR erst im letzten Quartal.
const AU_REIHE = arztgruppenReihe('pvs-kbv-fachaerzte.csv', 'Augenärzte', 'pvs-augenaerzte',
  [['403', 'FIDUS'], ['280', 'CGM MEDISTAR'], ['400', 'IFA-AUGENARZT'], ['086', 'DURIA']], 2020, 2025)
// Hautärzte und Urologen als Linien: CGM MEDISTAR und CGM TURBOMED gegen tomedo und medatixx, die vier, die an jedem
// Stichtag unter den Top 20 stehen und die Verschiebung zeigen (T2med stand Ende 2020 nicht in den Top 20).
const HA_REIHE = arztgruppenReihe('pvs-kbv-fachaerzte.csv', 'Hautärzte', 'pvs-hautaerzte',
  [['280', 'CGM MEDISTAR'], ['457', 'tomedo'], ['112', 'CGM TURBOMED'], ['462', 'medatixx']], 2020, 2025)
const UR_REIHE = arztgruppenReihe('pvs-kbv-fachaerzte.csv', 'Urologen', 'pvs-urologen',
  [['280', 'CGM MEDISTAR'], ['112', 'CGM TURBOMED'], ['457', 'tomedo'], ['462', 'medatixx']], 2020, 2025)
const PVS_FRAUEN = FA_REIHE.tabelle, PVS_KINDER = KI_REIHE.tabelle, PVS_ORTHO = OR_REIHE.tabelle, PVS_AUGEN = AU_REIHE.tabelle
// Nervenärzte (Nervenärzte, Neurologen, Psychiater): dieselben vier Systeme der Verschiebung; 2022 und 2023 liegen zwischen
// den Belegen 31.03.2022 und 31.12.2024 (für die Gruppe nicht öfter archiviert).
const NE_REIHE = arztgruppenReihe('pvs-kbv-fachaerzte.csv', 'Nervenärzte', 'pvs-nervenaerzte',
  [['112', 'CGM TURBOMED'], ['216', 'x.isynet'], ['280', 'CGM MEDISTAR'], ['462', 'medatixx']], 2020, 2025)
const PVS_HAUT = HA_REIHE.tabelle, PVS_URO = UR_REIHE.tabelle, PVS_NERVEN = NE_REIHE.tabelle

// ---------- Frauenanteil nach Fachgruppe (KBV-Gesundheitsdaten, Bundesarztregister), 2016–2025 ----------
// Alle Werte belegt, auf 0,1 Prozent gerundet (die KBV liefert für 2025 drei Nachkommastellen).
const GE = csv('aerzteschaft-geschlecht.csv')
const fa = (j, n) => { const x = GE.find((z) => z.stichtag === `${j}-12-31` && z.reihe === `frauenanteil_${n}`); return x ? Math.round(Number(x.wert) * 10) / 10 : null }
const FRAUENANTEIL = {
  headers: ['Jahr', 'Psychotherapeuten', 'Frauenärzte', 'Hausärzte', 'Chirurgie, Orthopädie'],
  rows: Array.from({ length: 10 }, (_, i) => 2016 + i).map((j) => [String(j), fa(j, 'psychologische_psychotherapeuten'), fa(j, 'frauenaerzte'), fa(j, 'hausaerzte'), fa(j, 'chirurgen_orthopaeden')]),
}
for (const r of FRAUENANTEIL.rows) if (r.slice(1).some((v) => v == null)) throw new Error(`frauenanteil: Wert fehlt ${r}`)

// ---------- Facharztanerkennungen nach KBV-Arztgruppe, 2016–2025 (KBV-Gesundheitsdaten nach BÄK-Ärztestatistik) ----------
// Alle Werte belegt. Gegenprobe Allgemeinmedizin 2023–2025 gegen BÄK-Tabelle 9 (gleiche Herkunft); unabhängige Zweitquelle
// im Text: geförderte Weiterbildungsärzte Allgemeinmedizin (KBV-Evaluationsberichte).
const WB = csv('weiterbildung.csv')
const wb = (j, r) => { const x = WB.find((z) => z.stichtag === `${j}-12-31` && z.reihe === r); return x ? Number(x.wert) : null }
for (const j of [2023, 2024, 2025]) if (wb(j, 'anerkennungen_allgemeinaerzte') !== wb(j, 'baek_t9_allgemeinmedizin')) throw new Error(`facharzt-anerkennungen: Allgemeinmedizin ${j} weicht von BÄK-Tabelle 9 ab`)
const ANERKENNUNGEN = {
  headers: ['Jahr', 'Internisten', 'Allgemeinärzte', 'Chirurgen', 'Kinderärzte'],
  rows: Array.from({ length: 10 }, (_, i) => 2016 + i).map((j) => [String(j), wb(j, 'anerkennungen_internisten'), wb(j, 'anerkennungen_allgemeinaerzte'), wb(j, 'anerkennungen_chirurgen'), wb(j, 'anerkennungen_kinderaerzte')]),
}
for (const r of ANERKENNUNGEN.rows) if (r.slice(1).some((v) => v == null)) throw new Error(`facharzt-anerkennungen: Wert fehlt ${r}`)

// ---------- Medizinstudierende nach Geschlecht, 2014–2023 (KBV-Gesundheitsdaten nach Destatis 21311) ----------
// Alle Werte belegt. Gegenprobe: 2023 = Wintersemester 2022/23 laut Statista nach Destatis (113.383, davon 73.244 Frauen).
const MS = csv('medizinstudium.csv')
const ms = (j, r) => { const x = MS.find((z) => z.stichtag === `${j}-12-31` && z.reihe === r); return x ? Number(x.wert) : null }
if (ms(2023, 'studierende_weiblich') !== ms(2023, 'statista_studierende_ws2022_23_weiblich') || ms(2023, 'studierende_gesamt') !== ms(2023, 'statista_studierende_ws2022_23_gesamt')) throw new Error('medizinstudierende: 2023 weicht von Destatis/Statista ab')
const MEDIZINSTUDIUM = {
  headers: ['Jahr', 'Studentinnen', 'Studenten'],
  rows: Array.from({ length: 10 }, (_, i) => 2014 + i).map((j) => [String(j), ms(j, 'studierende_weiblich'), ms(j, 'studierende_maennlich')]),
}
for (const r of MEDIZINSTUDIUM.rows) if (r.slice(1).some((v) => v == null)) throw new Error(`medizinstudierende: Wert fehlt ${r}`)

// ---------- Digitale Angebote hausärztlicher Praxen, 2018–2025 (PraxisBarometer über KBV-Gesundheitsdaten) ----------
// Nur Angebote, die in allen acht Jahren abgefragt wurden (Videosprechstunde erst ab 2020, DiGA ab 2022 – nicht im Bild).
// Welle 2026 steht in der Rohdatei, aber ohne Online-Terminbuchung (von der KBV nicht mehr ausgewiesen): Grafik bis 2025.
const DA = csv('praxis-digitale-angebote.csv')
const da = (j, n) => { const x = DA.find((z) => z.stichtag === `${j}-12-31` && z.reihe === `pb_angebot_${n}_hausaerztlich`); return x ? Number(x.wert) : null }
const DIGITALE_ANGEBOTE = {
  headers: ['Jahr', 'Online-Rezeptbestellung', 'Online-Terminbuchung', 'Terminerinnerung'],
  rows: Array.from({ length: 8 }, (_, i) => 2018 + i).map((j) => [String(j), da(j, 'online_rezept'), da(j, 'online_termin'), da(j, 'erinnerung')]),
}
for (const r of DIGITALE_ANGEBOTE.rows) if (r.slice(1).some((v) => v == null)) throw new Error(`digitale-angebote: Wert fehlt ${r}`)

// ---------- Digitale Kommunikation: mit anderen Praxen und mit Krankenhäusern, 2018–2026 (PraxisBarometer, KBV I.1.7.2) ----------
// Gezeigt: Anteil der Praxen, die (nahezu) komplett oder mehrheitlich digital kommunizieren = Summe zweier veröffentlichter
// Anteile (gerechnet, auf 0,1 gerundet). 2020 ist nicht belegt: Die KBV zeigt für beide Gruppen dieselben Werte, die
// IGES-Folien lassen das Jahr aus – linear zwischen 2019 und 2021 (stuetze), markiert in der Rohdatei und der Dateninfo.
const KO = csv('praxis-kommunikation.csv')
const ko = (j, g) => { const w = (k) => { const x = KO.find((z) => z.stichtag === `${j}-12-31` && z.reihe === `kommunikation_${g}_${k}`); return x ? Number(x.wert) : null }; const a = w('komplett_digital'), b = w('mehrheitlich_digital'); return a == null || b == null ? null : a + b }
const koReihe = (g) => { const p = {}; for (const j of [2018, 2019, 2021, 2022, 2023, 2024, 2025, 2026]) p[j] = ko(j, g); return (j) => Math.round(stuetze(p, j) * 10) / 10 }
const koP = koReihe('praxen'), koK = koReihe('krankenhaeuser')
const KOMMUNIKATION = {
  headers: ['Jahr', 'Mit anderen Praxen', 'Mit Krankenhäusern'],
  rows: Array.from({ length: 9 }, (_, i) => 2018 + i).map((j) => [String(j), koP(j), koK(j)]),
}
if (KOMMUNIKATION.rows.some((r) => r.slice(1).some((v) => !Number.isFinite(v)))) throw new Error('kommunikation-digital: Wert fehlt')

// ---------- Anerkannte Praxisnetze nach Stufe, 2015–2024 (KBV-Monitoring) ----------
// Alle Werte belegt; die drei Stufen ergeben in jedem Jahr die Gesamtzahl (geprüft).
const PN = csv('praxisnetze.csv')
const pn = (j, n) => { const x = PN.find((z) => z.stichtag === `${j}-12-31` && z.reihe === `praxisnetze_${n}`); return x ? Number(x.wert) : null }
const PRAXISNETZE = {
  headers: ['Jahr', 'Basisstufe', 'Stufe 1', 'Stufe 2'],
  rows: Array.from({ length: 10 }, (_, i) => 2015 + i).map((j) => [String(j), pn(j, 'basisstufe'), pn(j, 'stufe_1'), pn(j, 'stufe_2')]),
}
for (const r of PRAXISNETZE.rows) if (r[1] + r[2] + r[3] !== pn(Number(r[0]), 'gesamt')) throw new Error(`praxisnetze: Stufen ≠ Gesamt ${r}`)

// ---------- Terminservicestellen: vermittelte Termine je Arztgruppe, 2016–2025 (KBV-Evaluationsberichte) ----------
// Nur Gruppen, die in allen Jahren vermittelt wurden (Psychotherapeuten erst ab 2017, Hausärzte ab 2019 – nicht im Bild).
const TS = csv('terminservicestellen.csv')
const ts = (j, n) => { const x = TS.find((z) => z.stichtag === `${j}-12-31` && z.reihe === `tss_vermittlungen_${n}`); return x ? Number(x.wert) : null }
const TSS = {
  headers: ['Jahr', 'Fachinternisten', 'Nervenärzte', 'Chirurgen, Orthopäden', 'Augenärzte'],
  rows: Array.from({ length: 10 }, (_, i) => 2016 + i).map((j) => [String(j), ts(j, 'fachinternisten'), ts(j, 'nervenaerzte'), ts(j, 'chirurgen_orthopaeden'), ts(j, 'augenaerzte')]),
}
for (const r of TSS.rows) if (r.slice(1).some((v) => !(v > 0))) throw new Error(`tss-vermittlungen: Wert fehlt oder 0 ${r}`)

// ---------- Arbeitsunfähigkeitsfälle der GKV-Mitglieder, 2015–2024 (KG2-Statistik des BMG über KBV) ----------
// Alle Werte belegt, in Mio. auf 0,1 gerundet. Ursache des Sprungs 2022 umstritten (DAK: eAU-Meldeeffekt; DIW: Atemwegsinfekte).
const AU = csv('arbeitsunfaehigkeit.csv')
const au = (j, r) => { const x = AU.find((z) => z.stichtag === `${j}-12-31` && z.reihe === r); return x ? Number(x.wert) : null }
const AU_FAELLE = {
  headers: ['Jahr', 'AU-Fälle'],
  rows: Array.from({ length: 10 }, (_, i) => 2015 + i).map((j) => [String(j), Math.round(au(j, 'au_faelle') / 1e5) / 10]),
}
for (const r of AU_FAELLE.rows) if (!(r[1] > 0)) throw new Error(`au-faelle: Wert fehlt ${r}`)

// ---------- E-Rezept-Quote je Fachgruppe, Q1 2024 bis Q2 2026 (KBV aus GAMSI-Daten des GKV-SV) ----------
// Alle zehn Quartale belegt (Q1 2026 am 15.12.2026 von der KBV revidiert, alter Wert in der Rohdatei), auf 0,1 Prozentpunkte gerundet (Q4 2025 liefert die KBV mit drei Nachkommastellen).
const EQ = csv('erezept-quote.csv')
const eqQ = [...new Set(EQ.filter((z) => z.reihe === 'erezept_quote_gesamt').map((z) => z.stichtag))].sort()
const eq = (st, n) => { const x = EQ.find((z) => z.stichtag === st && z.reihe === `erezept_quote_${n}`); return x ? Number(x.wert) : null }
const EREZEPT_QUOTE = {
  headers: ['Quartal', 'Frauenärzte', 'Hausärzte', 'Fachinternisten', 'Kinderärzte'],
  rows: eqQ.map((st) => { const [j, m] = st.split('-').map(Number); return [`${j}-Q${Math.ceil(m / 3)}`, eq(st, 'frauenaerzte'), eq(st, 'hausaerzte'), eq(st, 'fachinternisten'), eq(st, 'kinderaerzte')] }),
}
if (eqQ.length !== 10) throw new Error(`erezept-quote: ${eqQ.length} statt 10 Quartale`)
for (const r of EREZEPT_QUOTE.rows) if (r.slice(1).some((v) => !(v > 0 && v < 100))) throw new Error(`erezept-quote: Wert fehlt ${r}`)

// ---------- Geförderte Weiterbildung Allgemeinmedizin je Land, 2015–2024 (KBV aus den Evaluationsberichten § 75a SGB V) ----------
// Alle Werte belegt (Köpfe im Jahr). Ab 2017 ist die Summe der Länder 39 bis 89 Köpfe größer als der Bundeswert –
// vermutlich Ärzte, die im Jahr die KV wechseln und in zwei Ländern zählen. Geprüft: höchstens 1 Prozent.
const WF = csv('weiterbildung-foerderung.csv')
const wf = (j, n) => { const x = WF.find((z) => z.stichtag === `${j}-12-31` && z.reihe === `aiw_allgemeinmedizin_${n}`); return x ? Number(x.wert) : null }
const WF_LAENDER = ['baden_wuerttemberg', 'bayern', 'berlin', 'brandenburg', 'bremen', 'hamburg', 'hessen', 'mecklenburg_vorpommern', 'niedersachsen', 'nordrhein_westfalen', 'rheinland_pfalz', 'saarland', 'sachsen', 'sachsen_anhalt', 'schleswig_holstein', 'thueringen']
const WEITERBILDUNG_AM = {
  headers: ['Jahr', 'Bayern', 'Nordrhein-Westfalen', 'Baden-Württemberg', 'Niedersachsen'],
  rows: Array.from({ length: 10 }, (_, i) => 2015 + i).map((j) => [String(j), wf(j, 'bayern'), wf(j, 'nordrhein_westfalen'), wf(j, 'baden_wuerttemberg'), wf(j, 'niedersachsen')]),
}
for (const r of WEITERBILDUNG_AM.rows) if (r.slice(1).some((v) => !(v > 0))) throw new Error(`weiterbildung-allgemeinmedizin: Wert fehlt ${r}`)
for (let j = 2015; j <= 2024; j++) {
  const summe = WF_LAENDER.reduce((a, n) => a + wf(j, n), 0), bund = wf(j, 'deutschland')
  if (summe < bund || summe - bund > bund * 0.01) throw new Error(`weiterbildung-allgemeinmedizin: Länder ${summe} ≠ Bund ${bund} (${j})`)
}

// ---------- Apotheken ohne Filiale und Filialapotheken, 2015–2024 (ABDA-Statistik) ----------
// Belegt: 2015, 2020–2024 (Jahrbücher 2024 und 2025); Filialen 2021 = Gesamtzahl − Haupt-/Einzelapotheken.
// 2016–2019 linear zwischen 2015 und 2020 (stuetze), markiert in pvs-gerechnet.json unter 'apotheken-filialen'.
// Gegenprobe: In belegten Jahren ergeben Haupt-/Einzelapotheken + Filialen genau die Gesamtzahl.
const APO = csv('apotheken.csv')
const apo = (j, n) => { const x = APO.find((z) => z.stichtag === `${j}-12-31` && z.reihe === `apotheken_${n}`); return x ? Number(x.wert) : null }
const apoGerechnet = []
const apoPunkte = (n) => Object.fromEntries([2015, 2020, 2021, 2022, 2023, 2024].map((j) => [j, n === 'filialen' && j === 2021 ? apo(j, 'gesamt') - apo(j, 'haupt_einzel') : apo(j, n)]))
const apoReihe = (n, name) => {
  const p = apoPunkte(n)
  return (j) => {
    const v = Math.round(stuetze(p, j))
    if (apo(j, n) == null) apoGerechnet.push({ jahr: j, system: name, wert: v, methode: j === 2021 ? 'Gesamtzahl − Haupt-/Einzelapotheken (ABDA 2024)' : 'linear zwischen 2015 und 2020 (ABDA-Jahrbuch 2025)' })
    return v
  }
}
const apoOhne = apoReihe('ohne_filiale', 'Ohne Filiale'), apoFil = apoReihe('filialen', 'Filialapotheken')
const APOTHEKEN = {
  headers: ['Jahr', 'Ohne Filiale', 'Filialapotheken'],
  rows: Array.from({ length: 10 }, (_, i) => 2015 + i).map((j) => [String(j), apoOhne(j), apoFil(j)]),
}
for (const j of [2015, 2020, 2021, 2022, 2023, 2024]) if (apo(j, 'haupt_einzel') + apoPunkte('filialen')[j] !== apo(j, 'gesamt')) throw new Error(`apotheken: Haupt + Filialen ≠ Gesamt (${j})`)
for (let j = 2016; j <= 2019; j++) {
  const haupt = Math.round(stuetze(apoPunkte('haupt_einzel'), j)), abw = haupt + apoFil(j) - apo(j, 'gesamt')
  if (Math.abs(abw) > 100) throw new Error(`apotheken: gerechnete Summe weicht ${abw} von der Gesamtzahl ab (${j})`)
}
apoGerechnet.splice(0, apoGerechnet.length, ...[...new Map(apoGerechnet.map((g) => [g.system + g.jahr, g])).values()])

// ---------- Praxissoftware seit 1991 (Wunsch des Nutzers 25.11.2026: „rechne es zusammen, aber belege es gut“) ----------
// Vor 1997 gibt es keine Installationszahlen je System. Belegt sind (data/raw/pvs-frueh-1989-1997.csv, alles KBV über
// das Deutsche Ärzteblatt): die EDV-Quote je Jahr, Bestandsanteile der Anbieter 1989 (Top 60) und 1990/91 (Top 5),
// Verkaufsanteile 1992 (Top 15), 1993 (Top 5) und 1994 (Top 20) mit der Zahl der Verkäufe. Das Modell:
//  1. Gesamtbestand G(j) = EDV-Quote(j) × Vertragsärzte(j) × Installationen je EDV-Arzt(j).
//     Vertragsärzte = BÄK-Zahl der ambulant tätigen Ärzte × 0,944 (Verhältnis Ende 1993: 38.336 EDV-Ärzte = 36 %,
//     also 106.489 Vertragsärzte, zu 112.773 ambulant Tätigen). Installationen je EDV-Arzt linear zwischen 0,882
//     (30.09.1989: 5.761 Anlagen, 6.533 Ärzte) und dem Wert 1997 (69.252 Installationen).
//  2. Bestand 1991 je Linie: Top 5 belegt (Anteil × G), übrige aus dem Anteil 1989, skaliert auf den Rest; nicht unter
//     den Top 60 von 1989 = 0,1 % (halbe Listengrenze).
//  3. 1992–1994: Bestand = (Vorjahr + Anteil an den Verkäufen × Verkäufe) × k, k so, dass die Summe G ergibt.
//     Verkaufsanteil nicht gelistet = halbe Listengrenze; 1993 außerhalb der Top 5 linear zwischen 1992 und 1994.
//  4. 1995, 1996: Anteil am Bestand linear zwischen 1994 (Modell) und 1997 (KBV-Liste) × G.
//  5. Ab 1997 die KBV-Systemwerte (1997, Mitte 1998, Anfang 1999, Mitte 2000, Mitte 2001, 2005, 2007), Jahresenden
//     linear dazwischen; fehlt ein System in einer Top-Liste, höchstens die Listengrenze; ab 2007 der Datensatz
//     pvs-installationen-2007 (gleiche Rechenwege). Nicht mehr in der vollständigen Liste 2007 = 0.
const FR = csv('pvs-frueh-1989-1997.csv')
const fr = (reihe, st) => { const x = FR.find((z) => z.reihe === reihe && (!st || z.stichtag === st)); return x ? Number(x.wert) : null }
const AMB = (j) => fr('aerzte_ambulant_baek', `${j}-12-31`)
const VERH = fr('edv_abrechnende_vertragsaerzte') / 0.36 / AMB(1993)
const QUOTE = { 1991: fr('edv_quote_alle_kven', '1991-12-31'), 1992: fr('edv_quote', '1992-12-31'), 1993: fr('edv_quote', '1993-12-31'), 1994: fr('edv_quote', '1994-12-31'), 1995: fr('edv_quote', '1995-12-31'), 1996: fr('edv_quote', '1996-12-31'), 1997: fr('edv_quote', '1997-12-31') }
const SUMME97 = Number(INST.find((r) => r.stichtag === '1997-12-31' && r.system === '__SUMME__').installationen)
const r89 = fr('edv_anlagen', '1989-09-30') / fr('edv_abrechnende_aerzte', '1989-09-30')
const r97 = SUMME97 / (QUOTE[1997] / 100 * AMB(1997) * VERH)
const jeArzt = (j) => r89 + (r97 - r89) * (j - 1989.75) / (1997 - 1989.75)
const GESAMT = Object.fromEntries([1991, 1992, 1993, 1994, 1995, 1996].map((j) => [j, QUOTE[j] / 100 * AMB(j) * VERH * jeArzt(j)]))
GESAMT[1997] = SUMME97
// Linien: Name im Video → Systeme der KBV-Listen (ab 1997), Namen in den Anbieter-/Verkaufslisten 1989–1994, Spalte in
// pvs-installationen-2007. Zuordnungen mit Beleg in recherche/pvs-kbv-historie.md (Nachtrag 2, „Zuordnung der 1997er
// Namen“); SISYMED 1989 = Anbieter Siemens, dazu ab 1991 die Nixdorf-Kunden (Medias, DÄ 1992 A-846).
const LINIEN = [
  ['MEDISTAR', ['CGM MEDISTAR (BLACK PRO)', 'MEDISTAR (Prolog-Version)', 'MEDISTAR (Windows-Version)'], ['Medistar', 'MEDISTAR'], 'CGM MEDISTAR'],
  ['TURBOMED', ['TURBOMED', 'TURBOMED (DOS-Version)', 'TURBOMED (Windows-Version)'], ['TURBOMED'], 'CGM TURBOMED'],
  ['MCS-INA', ['MCS-INA'], ['MCS'], null],
  ['DOCexpert / x.comfort', ['DOC EXPERT (Systemfamilie 1997)', 'x.comfort (ehem. DOCcomfort)', 'DOCexpert (KBV-Zeile 2005)'], ['DOC EXPERT'], 'x.comfort'],
  ['Pitney Bowes', [], ['Pitney', 'PITNEY BOWES'], null],
  ['SISYMED', ['SISYMED'], ['Siemens', 'SISYMED'], null],
  ['ARCOS', ['ARCOS'], ['Arcos', 'ARCOS'], null],
  ['DAVID', ['DAVID'], ['Data-Vital', 'DATA-VITAL'], 'DAVID'],
  ['QUINCY', ['QUINCY PCNET', 'QUINCY WIN'], ['Frey', 'FREY', 'FREY ADV'], 'QUINCY WIN'],
  ['Compudent', [], ['Compudent', 'COMPUDENT'], null],
  ['Tappeser', [], ['Tappeser', 'TAPPESER'], null],
  ['SYSMED-KDV', ['SYSMED-KDV'], ['Sysmed', 'SYSMED'], null],
  ['ALBIS', ['ALBIS', 'ALBIS DOS (Altversion)', 'ALBIS ON WINDOWS (eigene KBV-Zeile 1997)'], ['Albis', 'ALBIS'], 'CGM ALBIS'],
  ['LEISYS', ['LEISYS'], ['LEISYS'], null],
  ['DORSYMED', ['DORSYMED'], ['DORSYMED'], null],
  ['S + N', ['S + N ARZTSYSTEM'], ['S + N'], null],
  ['easymed', ['easymed'], ['PROMEDICO'], 'easymed'],
  ['DURIA', ['DURIA'], ['DURIA'], 'DURIA'],
  ['x.isynet', ['x.isynet (ehem. MCS-ISYNET)'], [], 'x.isynet'],
  ['x.concept', ['x.concept (ehem. DOCconcept)'], [], 'x.concept'],
  ['CGM M1 PRO', ['CGM M1 PRO (ehem. CompuMED M1)'], [], 'CGM M1 PRO'],
  ['Medical Office', ['Medical Office'], [], 'Medical Office'],
  ['tomedo', [], [], 'tomedo'],
  ['T2med', [], [], 'T2med'],
  ['medatixx', [], [], 'medatixx'],
]
const frGerechnet = []
const merkeF = (jahr, linie, wert, methode) => { frGerechnet.push({ jahr, system: linie, wert: Math.round(wert), methode }); return wert }
// Bestand 1991
const top5 = (namen) => namen.map((n) => fr(`anbieteranteil_top5:${n}`, '1991-12-31')).find((v) => v != null)
const a89 = (namen) => namen.map((n) => fr(`anbieteranteil:${n}`, '1989-09-30')).find((v) => v != null)
const TOP5_89 = ['MCS', 'Pitney', 'Medistar', 'Arcos', 'Siemens'].reduce((a, n) => a + fr(`anbieteranteil:${n}`, '1989-09-30'), 0)
const TOP5_91 = ['MEDISTAR', 'MCS', 'PITNEY BOWES', 'SISYMED', 'ARCOS'].reduce((a, n) => a + fr(`anbieteranteil_top5:${n}`, '1991-12-31'), 0)
const bestand = { 1991: {} }
for (const [name, , alt] of LINIEN) {
  const t = top5(alt), a = a89(alt)
  const anteil = t != null ? t : a != null ? a * (100 - TOP5_91) / (100 - TOP5_89) : alt.length ? 0.1 : 0
  bestand[1991][name] = anteil / 100 * GESAMT[1991]
  merkeF(1991, name, bestand[1991][name], t != null ? 'KBV-Anteil am Bestand 1991 × gerechneter Gesamtbestand' : a != null ? 'KBV-Anteil 1989, auf den Rest neben den Top 5 von 1991 skaliert, × Gesamtbestand' : alt.length ? '1989 nicht unter den Top 60 (unter 0,2 %): 0,1 % angenommen' : 'vor Markteintritt: 0')
}
// Verkäufe 1992–1994
const LISTE = { 1992: ['1992-09-30', 1.3], 1993: ['1993-12-31', null], 1994: ['1994-12-31', 1.4] }
const vk = (alt, j) => { const [st, grenze] = LISTE[j]; const v = alt.map((n) => fr(`verkaufsanteil:${n}`, st)).find((x) => x != null); return v != null ? v : alt.length ? grenze / 2 : 0 }
for (const j of [1992, 1993, 1994]) {
  const verk = fr('verkaeufe_gesamt', `${j}-12-31`), roh = {}
  for (const [name, , alt] of LINIEN) {
    const anteil = j === 1993 ? (alt.map((n) => fr(`verkaufsanteil:${n}`, '1993-12-31')).find((x) => x != null) ?? (vk(alt, 1992) + vk(alt, 1994)) / 2) : vk(alt, j)
    roh[name] = bestand[j - 1][name] + anteil / 100 * verk
  }
  const k = GESAMT[j] / (GESAMT[j - 1] + verk)
  bestand[j] = Object.fromEntries(Object.entries(roh).map(([n, v]) => [n, merkeF(j, n, v * k, `Bestand ${j - 1} + KBV-Verkaufsanteil ${j} × ${verk} Verkäufe, × ${k.toFixed(3)} auf den Gesamtbestand`)]))
}
// Ab 1997: KBV-Systemwerte je Linie
const sysPunkte = (system) => Object.fromEntries(INST.filter((r) => r.system === system).map((r) => [zeitpunkt(r.stichtag), Number(r.installationen)]))
// Stützpunkte einer Linie: Summe ihrer Systeme je Stichtag (ein Teilsystem, das an dem Stichtag nicht gelistet ist, zählt
// dort nicht – erst summieren, dann interpolieren, sonst hielte stuetze() die Windows-Version rückwärts bis 1997).
const LISTEN_GRENZE_2005 = 1038
const linPunkte = (systeme) => {
  const p = {}
  for (const r of INST) if (systeme.includes(r.system)) { const z = zeitpunkt(r.stichtag); p[z] = (p[z] ?? 0) + Number(r.installationen) }
  if (!Object.keys(p).length) return p
  if (!(2007 in p)) p[2007] = 0
  if (!(2005 in p)) p[2005] = Math.min(stuetze(p, 2005), LISTEN_GRENZE_2005 - 1)
  return p
}
const D3SP = PVS_ARZT_2007.headers
const linieAb97 = (systeme, d3, j) => {
  if (j >= 2007) return d3 ? PVS_ARZT_2007.rows[j - 2007][D3SP.indexOf(d3)] : 0
  const p = linPunkte(systeme)
  return Object.keys(p).length ? stuetze(p, j) ?? 0 : 0
}
const JAHRE_91 = jahre(1991, 2025)
const anteil97 = (systeme) => systeme.reduce((a, s) => a + (sysPunkte(s)[1997] ?? 0), 0) / SUMME97
const PVS_1991 = {
  headers: ['Jahr', ...LINIEN.map(([n]) => n)],
  rows: JAHRE_91.map((j) => [String(j), ...LINIEN.map(([name, systeme, alt, d3]) => {
    if (j <= 1994) return Math.round(bestand[j][name])
    if (j <= 1996) {
      const a97 = systeme.length ? anteil97(systeme) : alt.length ? 52 / SUMME97 : 0
      const a = bestand[1994][name] / GESAMT[1994] + (a97 - bestand[1994][name] / GESAMT[1994]) * (j - 1994) / 3
      return Math.round(merkeF(j, name, a * GESAMT[j], `Anteil linear zwischen 1994 (Modell) und 1997 (KBV${systeme.length ? '' : ': nicht unter den Top 60, 52 = halbe Listengrenze angenommen'}) × Gesamtbestand ${Math.round(GESAMT[j])}`))
    }
    if (!systeme.length && !d3) return j === 1997 ? Math.round(merkeF(j, name, 52, 'nicht unter den Top 60 der KBV 1997 (unter 104): 52 = halbe Listengrenze angenommen, danach 0')) : 0
    const v = Math.round(linieAb97(systeme, d3, j))
    const belegtJ = systeme.some((s) => INST.some((r) => r.system === s && r.stichtag === `${j}-12-31`))
    if (j < 2007 && !belegtJ) merkeF(j, name, v, 'linear zwischen den KBV-Belegen (1997, 1998, 1999, 2000, 2001, 2005, 2007); fehlt in einer Top-Liste: höchstens Listengrenze, 2007 nicht gelistet = 0')
    return v
  })]),
}
for (const r of PVS_1991.rows) if (r.slice(1).some((v) => !(v >= 0))) throw new Error(`pvs-installationen-1991: Wert fehlt ${r}`)
const GESAMT_1991 = Object.fromEntries(Object.entries(GESAMT).map(([j, v]) => [j, Math.round(v)]))

// ---------- Download zur Säulenseite (Praxisverwaltungssysteme in Deutschland) ----------
// Liegt in public/tabellen/, nicht in public/daten/: Das leert build-artikel.mjs bei jedem Build.
// Alle erfassten Systeme mit Installationen Q4/2025 und Q3/2025 und den KBV-Zulassungen (Stand des Verzeichnisses).
// Belegte Werte, nichts gerechnet. Epikur und SMARTY wie auf der Seite als „gemischt“.
{
  const EINSATZ = { arzt: 'Arztpraxis', psychotherapie: 'Psychotherapie', kis: 'Krankenhaus', unklar: 'Sonstige' }
  const ZUL = csv('pvs-zulassungen.csv'), zStand = ZUL.map((z) => z.stand).sort().at(-1)
  const q = (st, n) => INST.find((r) => r.stichtag === st && r.system === n)
  const zeilen = INST.filter((r) => r.stichtag === '2025-12-31' && r.system !== '__SUMME__')
    .sort((x, y) => Number(y.installationen) - Number(x.installationen))
    .map((r) => {
      const z = ZUL.find((x) => x.stand === zStand && x.system === r.system) ?? {}
      const einsatz = ['Epikur', 'SMARTY'].includes(r.system) ? 'gemischt' : EINSATZ[r.klasse] ?? r.klasse
      return [r.system, r.hersteller.replace(/\s*\(.*\)$/, ''), einsatz, r.installationen, q('2025-09-30', r.system)?.installationen ?? '', z.ldt_befund ?? '', z.earztbrief ?? '', z.kim_1click ?? '']
    })
  const feld = (v) => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v)
  fs.mkdirSync('sites/humanmedizin/public/tabellen', { recursive: true })
  fs.writeFileSync('sites/humanmedizin/public/tabellen/pvs-systeme-2025.csv',
    [['system', 'hersteller', 'einsatz', 'installationen_2025_12_31', 'installationen_2025_09_30', `zulassung_ldt_befund_import_${zStand}`, `zulassung_earztbrief_${zStand}`, `zulassung_1click_kim_${zStand}`], ...zeilen].map((r) => r.map(feld).join(',')).join('\n') + '\n')
}

// ---------- Ausgabe ----------
const emit = (name, w) => `export const ${name} = {\n  headers: ${JSON.stringify(w.headers)},\n  rows: [\n${w.rows.map((r) => '    [' + r.map(lit).join(', ') + '],').join('\n')}\n  ],\n}\n`
fs.writeFileSync('sites/humanmedizin/samples/data.ts', `// Automatisch erzeugt von sites/humanmedizin/scripts/build-samples.mjs aus sites/humanmedizin/data/raw/ – nicht von Hand editieren.\n/* eslint-disable */\n` +
  [emit('PVS_ARZT', PVS_ARZT), emit('PVS_HERSTELLER', PVS_HERSTELLER), emit('PVS_ARZT_2007', PVS_ARZT_2007), emit('PVS_PSYCHO', PVS_PSYCHO), emit('PVS_AUFSTEIGER', PVS_AUFSTEIGER), emit('PVS_KIS', PVS_KIS), emit('PVS_SALDO', PVS_SALDO), emit('EARZTBRIEF_MONAT', EARZTBRIEF_MONAT), emit('AERZTE_PRAXISFORM', AERZTE_PRAXISFORM), emit('MVZ_ANZAHL', MVZ_ANZAHL), emit('LABOR_AERZTE', LABOR_AERZTE), emit('LABORDATEN_PB', LABORDATEN_PB), emit('PVS_ALLGEMEIN', PVS_ALLGEMEIN), emit('EREZEPT_MONAT', EREZEPT_MONAT), emit('KIM_NUTZUNG', KIM_NUTZUNG), emit('MVZ_STATUS', MVZ_STATUS), emit('LABOR_HONORAR', LABOR_HONORAR), emit('EINZELPRAXEN', EINZELPRAXEN), emit('ARZTBRIEF_PB', ARZTBRIEF_PB), emit('EAU_MONAT', EAU_MONAT), emit('PVS_INTERNISTEN', PVS_INTERNISTEN), emit('PVS_FRAUEN', PVS_FRAUEN), emit('PVS_KINDER', PVS_KINDER), emit('PVS_ORTHO', PVS_ORTHO), emit('PVS_AUGEN', PVS_AUGEN), emit('PVS_HAUT', PVS_HAUT), emit('PVS_URO', PVS_URO), emit('PVS_NERVEN', PVS_NERVEN), emit('MVZ_TYPEN', MVZ_TYPEN), emit('EPA_NUTZUNG', EPA_NUTZUNG), emit('FRAUENANTEIL', FRAUENANTEIL), emit('ANERKENNUNGEN', ANERKENNUNGEN), emit('MEDIZINSTUDIUM', MEDIZINSTUDIUM), emit('DIGITALE_ANGEBOTE', DIGITALE_ANGEBOTE), emit('KOMMUNIKATION', KOMMUNIKATION), emit('PRAXISNETZE', PRAXISNETZE), emit('TSS', TSS), emit('AU_FAELLE', AU_FAELLE), emit('EREZEPT_QUOTE', EREZEPT_QUOTE), emit('WEITERBILDUNG_AM', WEITERBILDUNG_AM), emit('APOTHEKEN', APOTHEKEN), emit('PVS_1991', PVS_1991)].join('\n'))
const sortiert = (l) => [...l].sort((a, b) => a.system.localeCompare(b.system) || a.jahr - b.jahr)
fs.writeFileSync(path.join(RAW, 'pvs-gerechnet.json'), JSON.stringify({
  hinweis: 'Von sites/humanmedizin/scripts/build-samples.mjs erzeugt. Jeder Wert der Datensätze, der nicht direkt aus einem KBV-Bericht (Jahresende) stammt, mit Methode. pvs-hersteller ist die Summe von pvs-installationen und hat dieselben gerechneten Werte. Alles andere ist belegt (pvs-kbv-installationen.csv, pvs-kbv-luecken-1998-2012.csv).',
  summe_2017_2020: 'Gesamtzahl aller Installationen linear zwischen Q4/2016 (' + SUMME[2016] + ') und Q4/2021 (' + SUMME[2021] + ')',
  'pvs-installationen': sortiert(D1.gerechnet),
  'pvs-installationen-2007': sortiert(D3.gerechnet),
  'pvs-psychotherapie': sortiert(D4.gerechnet),
  'pvs-aufsteiger': sortiert(D5.gerechnet),
  'pvs-kis': sortiert(D6.gerechnet),
  'pvs-allgemeinmediziner': sortiert(amGerechnet),
  'pvs-internisten': sortiert(INT_REIHE.gerechnet),
  'pvs-frauenaerzte': sortiert(FA_REIHE.gerechnet),
  'pvs-kinderaerzte': sortiert(KI_REIHE.gerechnet),
  'pvs-orthopaeden': sortiert(OR_REIHE.gerechnet),
  'pvs-augenaerzte': sortiert(AU_REIHE.gerechnet),
  'pvs-hautaerzte': sortiert(HA_REIHE.gerechnet),
  'pvs-urologen': sortiert(UR_REIHE.gerechnet),
  'pvs-nervenaerzte': sortiert(NE_REIHE.gerechnet),
  'apotheken-filialen': sortiert(apoGerechnet),
  'pvs-installationen-1991': sortiert(frGerechnet),
  gesamtbestand_1991_1997: GESAMT_1991,
}, null, 1) + '\n')
console.log('PVS_ARZT', PVS_ARZT.headers.length - 1, 'Systeme,', D1.gerechnet.length, 'gerechnet; PVS_ARZT_2007', PVS_ARZT_2007.headers.length - 1, 'Systeme,', PVS_ARZT_2007.rows.length, 'Jahre,', D3.gerechnet.length, 'von', (PVS_ARZT_2007.headers.length - 1) * PVS_ARZT_2007.rows.length, 'gerechnet bzw. angenommen')

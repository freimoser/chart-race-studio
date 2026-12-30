/*
 * Mobilprüfung: lädt jede Seite in sieben Breiten vom kleinen Telefon bis zum Rechner und meldet,
 * was dort kaputtgeht – waagrechtes Scrollen der ganzen Seite, Elemente, die rechts aus dem Bild
 * ragen, zu kleine Schrift und zu kleine Tippziele. Optional ein Bildschirmfoto je Seite.
 *
 *   npm run dev                       (läuft auf :5173)
 *   node scripts/pruefe-mobil.mjs     [--fotos ordner] [--basis http://localhost:5173/] [--breite 360 | --breiten 320,768]
 *
 * Gemessen wird im Browser, nicht im Quelltext: Ob eine Tabelle überläuft, hängt an Schrift, Text
 * und Viewport zusammen. Exit 1, sobald eine Seite waagrecht scrollt oder etwas aus dem Bild ragt.
 */
import fs from 'node:fs'
import path from 'node:path'
import { starteChrome } from './lib/cdp.mjs'
import { PROFIL, sitePfad } from './lib/site.mjs'

const arg = (name, std) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : std }
const BASIS = arg('--basis', 'http://localhost:5173/').replace(/\/?$/, '/')
const FOTOS = arg('--fotos', '')
// Kleines iPhone SE, übliches Android, großes iPhone, Telefon quer, Tablet hoch, Tablet quer, Rechner.
const BREITEN = String(arg('--breiten', arg('--breite', '320,360,430,740,768,1024,1440'))).split(',').map(Number)
const MARKE = JSON.parse(fs.readFileSync(sitePfad('content/legal.json'), 'utf8')).siteName

// Alle statischen Seiten aus den Indizes, dazu Studio und Plan in ihren Zuständen.
const artikel = JSON.parse(fs.readFileSync(sitePfad('content/artikel-index.json'), 'utf8')).filter((a) => a.live)
const datenformat = (fs.existsSync(sitePfad('content/datenformat-index.json')) ? JSON.parse(fs.readFileSync(sitePfad('content/datenformat-index.json'), 'utf8')) : []).filter((d) => d.bereit)
const SEITEN = [
  ['start', ''],
  ['artikel-uebersicht', 'beitrag/'],
  ...artikel.map((a) => [`artikel-${a.slug}`, `beitrag/${a.slug}.html`]),
  ...PROFIL.seiten.map((x) => [x.name, x.pfad]),
  ...datenformat.map((d) => [`datenformat-${d.slug}`, d.pfad]),
  ['impressum', 'impressum.html'],
  ['datenschutz', 'datenschutz.html'],
  ['studio-leer', 'studio/'],
  ['studio-beispiel', `studio/?beispiel=${PROFIL.glaetteDatensaetze[0] ?? ''}`],
  ['redaktionsplan', 'studio/#redaktionsplan'],
]

// Läuft im Browser. Elemente in einem eigenen waagrechten Scrollbereich (Tabellen, Code) dürfen
// breiter sein als der Bildschirm – genau dafür gibt es den Bereich.
const MESSUNG = `(() => {
  const vw = document.documentElement.clientWidth
  const inScroller = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true } return false }
  const sichtbar = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0 }
  const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '')
  const text = (e) => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ').slice(0, 40)
  const ueberstand = []
  for (const e of document.querySelectorAll('body *')) {
    if (!sichtbar(e) || inScroller(e)) continue
    const r = e.getBoundingClientRect()
    if (r.right > vw + 1 || r.left < -1) ueberstand.push(name(e) + ' „' + text(e) + '“ ' + Math.round(r.left) + '…' + Math.round(r.right) + 'px')
  }
  const klein = []
  for (const e of document.querySelectorAll('p, li, a, button, td, th, span, label')) {
    if (!sichtbar(e) || !e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue
    if (e.closest('[data-buehne], svg, iframe')) continue
    const fs = parseFloat(getComputedStyle(e).fontSize)
    if (fs < 11) klein.push(name(e) + ' „' + text(e) + '“ ' + fs + 'px')
  }
  const tippen = []
  for (const e of document.querySelectorAll('a, button, input, select, [role=tab]')) {
    if (!sichtbar(e) || e.closest('p, li, td, .kasten, footer, figcaption, .meta, .liste')) continue
    const r = e.getBoundingClientRect()
    if (r.height < 32 && r.width < 200) tippen.push(name(e) + ' „' + text(e) + '“ ' + Math.round(r.width) + '×' + Math.round(r.height))
  }
  // Safari auf dem iPhone zoomt beim Antippen in jedes Feld mit kleinerer Schrift als 16 Pixel.
  const zoomt = [...document.querySelectorAll('input:not([type=range]):not([type=color]):not([type=checkbox]):not([type=file]), select, textarea')]
    .filter((e) => sichtbar(e) && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => name(e) + ' „' + text(e) + '“ ' + getComputedStyle(e).fontSize)
  return { zoomt: zoomt.slice(0, 6), scrollt: document.documentElement.scrollWidth > vw + 1, breite: document.documentElement.scrollWidth, vw, ueberstand: ueberstand.slice(0, 8), klein: klein.slice(0, 6), tippen: tippen.slice(0, 6) }
})()`

// Mehrere Breiten in einem Lauf: Die Seiten werden auf mehrere Chrome-Fenster verteilt, damit alle Geräte zusammen
// kaum länger dauern als früher eines. Zu viele Fenster verfälschen die Messung (Seiten sind dann nicht fertig).
const FENSTER = Math.max(1, Number(arg('--fenster', 5)))
const aufgaben = BREITEN.flatMap((breite) => SEITEN.map(([name, pfad]) => ({ breite, name, pfad })))
const ergebnis = new Map(BREITEN.map((x) => [x, []]))
const hoeheVon = (breite) => (breite >= 1024 ? 900 : breite >= 640 && breite < 768 ? 360 : 780) // 640–767: Telefon im Querformat
let fehler = 0
let jsFehler = 0
let abbruch = false

async function fenster(nr) {
  const b = await starteChrome({ breite: BREITEN[0], hoehe: 780, skala: 2, mobil: true, port: 9344 + nr })
  try {
    while (!abbruch && aufgaben.length) {
      const { breite, name, pfad } = aufgaben.shift()
      const hoehe = hoeheVon(breite)
      const mobil = breite < 1024
      await b.cdp('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 2, mobile: mobil })
      await b.oeffne(BASIS + pfad, { warteMs: pfad.startsWith('studio') ? 2500 : 500 })
      // Unter der Basisadresse kann ein ganz anderes Projekt laufen (etwa ein fremder Entwicklungsserver auf :5173).
      // Dann misst die Prüfung fremde Seiten und meldet deren Fehler als unsere. Deshalb zuerst die Marke prüfen.
      if (name === 'start' && !(await b.js(`document.body.innerText.includes(${JSON.stringify(MARKE)})`))) {
        console.error(`Unter ${BASIS} läuft nicht „${MARKE}“. Passenden Server starten oder --basis setzen (etwa http://localhost:4174/).`)
        process.exitCode = 2
        abbruch = true
        break
      }
      const m = await b.js(MESSUNG)
      // Kopfzeile nach dem Scrollen: Was stehen bleibt, fehlt dem Inhalt (30.12.2026: 100 Pixel auf dem Telefon).
      const klebt = mobil ? await b.js(`(async () => { scrollTo(0, 600); await new Promise((r) => setTimeout(r, 120)); const h = document.querySelector('header.site'); const x = h && scrollY > 200 ? Math.round(h.getBoundingClientRect().bottom) : 0; scrollTo(0, 0); return x })()`) : 0
      const kaputt = m.scrollt || m.ueberstand.length || klebt > 64 || (mobil && m.zoomt.length)
      if (kaputt) fehler++
      const zeilen = [`${kaputt ? '✗' : '✓'} ${name}${m.scrollt ? `  scrollt waagrecht (${m.breite} > ${m.vw}px)` : ''}`]
      for (const u of m.ueberstand) zeilen.push(`    ragt hinaus: ${u}`)
      if (klebt > 64) zeilen.push(`    Kopfzeile verdeckt beim Scrollen ${klebt}px (höchstens 64)`)
      if (mobil) {
        for (const z of m.zoomt) zeilen.push(`    iPhone zoomt beim Antippen (Schrift < 16px): ${z}`)
        for (const k of m.klein) zeilen.push(`    Hinweis, Schrift < 11px: ${k}`)
        for (const t of m.tippen) zeilen.push(`    Hinweis, Tippziel < 32px: ${t}`)
      }
      ergebnis.get(breite).push({ name, zeilen, auffaellig: zeilen.length > 1 || kaputt })
      if (FOTOS) {
        const ganz = await b.js('Math.min(document.documentElement.scrollHeight, 6000)')
        await b.cdp('Emulation.setDeviceMetricsOverride', { width: breite, height: ganz, deviceScaleFactor: 1, mobile: mobil })
        await b.warte(300)
        await b.foto(path.join(FOTOS, BREITEN.length > 1 ? String(breite) : '', `${name}.png`))
      }
    }
    jsFehler += b.fehler().length
  } finally { await b.ende() }
}

await Promise.all(Array.from({ length: Math.min(FENSTER, aufgaben.length) }, (_, i) => fenster(i)))
const folge = new Map(SEITEN.map(([name], i) => [name, i]))
if (!process.exitCode) {
  for (const [breite, seiten] of ergebnis) {
    seiten.sort((x, y) => folge.get(x.name) - folge.get(y.name))
    console.log(`\n${breite}px: ${seiten.length} Seiten`)
    for (const x of seiten) if (BREITEN.length === 1 || x.auffaellig) console.log(x.zeilen.join('\n'))
  }
  if (jsFehler) console.log(`\nJavaScript-Fehler: ${jsFehler}`)
  console.log(fehler ? `\n${fehler} Messungen mit Problemen (${BREITEN.join(', ')}px).` : `\nAlle Seiten auf ${BREITEN.join(', ')}px ohne Überlauf.`)
}
process.exit(process.exitCode || (fehler ? 1 : 0))

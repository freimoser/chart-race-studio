/**
 * Meldet geänderte Seiten über IndexNow (https://www.indexnow.org) an Bing, Yandex, Seznam, Naver und Yep.
 * Bing ist der Suchindex hinter der ChatGPT-Suche und Copilot: Eine Seite, die Bing kennt, kann dort zitiert
 * werden (GEO). Google nutzt IndexNow nicht – dort zählen Sitemap und Search Console.
 *
 *   SITE=humanmedizin node scripts/indexnow.mjs            Seiten mit lastmod der letzten 3 Tage
 *   SITE=humanmedizin node scripts/indexnow.mjs --alle     alle Seiten der Sitemap
 *   … --tage 7 · --trocken (nur anzeigen)
 *
 * Der Schlüssel liegt als sites/<seite>/public/<schlüssel>.txt und wird mit der Seite ausgeliefert (so prüft
 * IndexNow, dass die Meldung vom Betreiber kommt; er ist bewusst öffentlich). Läuft im Deploy nach dem
 * Ausliefern: wartet, bis die Schlüsseldatei live ist, liest die Sitemap von der Live-Seite und meldet.
 * Fehler brechen den Deploy nicht ab – die Seite ist dann trotzdem online.
 */
import fs from 'node:fs'
import path from 'node:path'
import { SITE_DIR, PROFIL } from './lib/site.mjs'

const arg = (name) => process.argv.includes(name)
const wert = (name, std) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : std }
const ALLE = arg('--alle')
const TROCKEN = arg('--trocken')
const TAGE = Number(wert('--tage', 3))

const basis = `https://${PROFIL.domain}`
const ordner = path.join(SITE_DIR, 'public')
const datei = fs.readdirSync(ordner).find((f) => /^[0-9a-f]{32}\.txt$/.test(f))
if (!datei) { console.log(`Kein IndexNow-Schlüssel in ${ordner} – nichts zu tun.`); process.exit(0) }
const key = datei.replace(/\.txt$/, '')
const keyLocation = `${basis}/${datei}`

const warte = (ms) => new Promise((r) => setTimeout(r, ms))
async function holen(url) {
  const r = await fetch(url, { headers: { 'cache-control': 'no-cache' } })
  return r.ok ? r.text() : null
}

// Die Schlüsseldatei muss erreichbar sein, sonst lehnt IndexNow ab (403). Pages braucht nach dem Push etwas.
let live = false
for (let i = 0; i < 30 && !live; i++) {
  live = (await holen(`${keyLocation}?v=${Date.now()}`))?.trim() === key
  if (!live) await warte(10_000)
}
if (!live) { console.log(`Schlüsseldatei ${keyLocation} nicht erreichbar – keine Meldung.`); process.exit(0) }

// Liegt der eben gebaute Stand vor (dist/sitemap.xml), warten, bis die Live-Sitemap ihm gleicht: Bei einem Push in
// einen gh-pages-Zweig baut Pages erst danach, und die alte Sitemap hätte keine neuen lastmod (Fehler vom 10.12.2026).
const gebaut = [fs.existsSync('dist/sitemap.xml') && fs.readFileSync('dist/sitemap.xml', 'utf8')].find((s) => s?.includes(`<loc>${basis}/`)) ?? null
let sitemap = await holen(`${basis}/sitemap.xml?v=${Date.now()}`)
for (let i = 0; gebaut && sitemap !== gebaut && i < 30; i++) {
  await warte(10_000)
  sitemap = await holen(`${basis}/sitemap.xml?v=${Date.now()}`)
}
if (gebaut && sitemap !== gebaut) console.log('Live-Sitemap gleicht nach 5 Minuten noch nicht dem Build – melde den Live-Stand.')
if (!sitemap) { console.log('Sitemap nicht erreichbar – keine Meldung.'); process.exit(0) }
const grenze = new Date(Date.now() - TAGE * 864e5).toISOString().slice(0, 10)
const urls = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)]
  .filter(([, , lastmod]) => ALLE || !lastmod || lastmod.slice(0, 10) >= grenze)
  .map(([, loc]) => loc)
if (!urls.length) { console.log(`Keine Seite mit lastmod ab ${grenze} – nichts zu melden.`); process.exit(0) }

console.log(`${urls.length} Seite(n) an IndexNow${TROCKEN ? ' (trocken)' : ''}:\n  ${urls.join('\n  ')}`)
if (TROCKEN) process.exit(0)
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: PROFIL.domain, key, keyLocation, urlList: urls }),
})
// 200 = angenommen, 202 = angenommen, Schlüssel wird noch geprüft. 422/403/429 = abgelehnt.
console.log(`IndexNow: ${r.status} ${r.statusText}`)
if (r.status >= 400) console.log(await r.text())

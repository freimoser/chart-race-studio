import type { VideoFormat } from './formats'
import type { ChartSettings } from './settings'

export interface Rect { x: number; y: number; w: number; h: number }

export interface StageLayout {
  width: number
  height: number
  padding: number
  title: { x: number; y: number; size: number; lines: string[]; lineHeight: number; align: 'left' | 'center' } | null
  subtitle: { x: number; y: number; size: number; lines: string[]; lineHeight: number; align: 'left' | 'center' } | null
  /** Farblegende unter dem Untertitel: je Eintrag Farbfeld und Text, Positionen absolut (Oberkante der Zeile). */
  legend: { size: number; swatch: number; items: { x: number; y: number; label: string; color: string }[] } | null
  chart: Rect
  date: { x: number; y: number; size: number; anchor: 'end' } | null
  caption: { x: number; y: number; size: number; lines: string[]; lineHeight: number } | null
  watermark: { x: number; y: number; size: number; anchor: 'start' | 'end'; baseline: 'top' | 'bottom'; logoSize: number } | null
  /** Basisschriftgröße für racing-bars (--base-font-size) */
  labelSize: number
}

export type MeasureFn = (text: string, font: string) => number

/** Zeilenumbruch anhand einer Messfunktion (Canvas measureText). */
export function wrapText(text: string, maxWidth: number, font: string, measure: MeasureFn, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w
    if (measure(test, font) <= maxWidth || !cur) cur = test
    else { lines.push(cur); cur = w }
    if (lines.length === maxLines) break
  }
  if (lines.length < maxLines && cur) lines.push(cur)
  else if (lines.length === maxLines && cur) {
    // Es blieb Text übrig: letzte Zeile mit Auslassungspunkten kennzeichnen
    const last = lines[maxLines - 1]
    lines[maxLines - 1] = measure(last + '…', font) <= maxWidth ? last + '…' : last.replace(/\s*\S*$/, '…')
  }
  return lines
}

export function fontString(size: number, weight: number, family: string) {
  return `${weight} ${size}px ${family}`
}

/**
 * Berechnet die Positionen aller Elemente auf der Bühne. Wird identisch von der
 * Live-Vorschau (DOM) und vom Export (Canvas) verwendet, damit beides deckungsgleich ist.
 */
export function computeLayout(format: VideoFormat, s: ChartSettings, measure: MeasureFn, family: string): StageLayout {
  const { width: W, height: H, preset: p } = format
  const pad = p.padding
  const contentW = W - pad * 2
  let y = pad

  const titleFont = fontString(p.titleSize, 700, family)
  const subFont = fontString(p.subtitleSize, 400, family)
  // Bei Datum oben rechts: Titelbreite reduzieren, damit sich nichts überlappt
  // Platzhalter nach Muster ersetzen, mit breiten Ziffern und Monatsnamen („Nov 2026“ ist doppelt so breit wie „2026“).
  const ERSATZ: Record<string, string> = { YYYY: '0000', YY: '00', MMMM: 'September', MMM: 'Nov', MM: '00', DD: '00', M: '00', D: '00', Q: 'Q0' }
  const datumsMuster = (s.dateTemplate && s.dateTemplate !== 'LABEL' ? s.dateTemplate : 'YYYY').replace(/YYYY|YY|MMMM|MMM|MM|DD|\bM\b|\bD\b|\bQ\b/g, (t) => ERSATZ[t])
  const dateW = s.showDate && p.dateTopRight ? measure(datumsMuster, fontString(p.dateSize, 700, family)) + pad * 0.5 : 0
  const textW = contentW - dateW

  let title: StageLayout['title'] = null
  if (s.title.trim()) {
    const lines = wrapText(s.title, textW, titleFont, measure, 2)
    const lh = p.titleSize * 1.15
    title = { x: s.titleAlign === 'center' ? W / 2 : pad, y, size: p.titleSize, lines, lineHeight: lh, align: s.titleAlign }
    y += lines.length * lh + p.titleSize * 0.25
  }
  let subtitle: StageLayout['subtitle'] = null
  if (s.subtitle.trim()) {
    // Beginnt der Untertitel unter der Datumsanzeige (zweizeiliger Titel im Hochformat), hat er die volle Breite.
    const subW = !(s.showDate && p.dateTopRight) || y >= pad + p.dateSize * 1.05 ? contentW : textW
    const lines = wrapText(s.subtitle, subW, subFont, measure, p.subtitleLines ?? 2)
    const lh = p.subtitleSize * 1.3
    subtitle = { x: s.titleAlign === 'center' ? W / 2 : pad, y, size: p.subtitleSize, lines, lineHeight: lh, align: s.titleAlign }
    y += lines.length * lh
  }
  // Farblegende: eine oder mehrere Zeilen mit Farbfeld und Text, umbrochen nach Breite. Text in der gedämpften
  // Schriftfarbe, nie in der Reihenfarbe – das Farbfeld trägt die Zuordnung.
  let legend: StageLayout['legend'] = null
  if (s.legend?.length) {
    const size = p.subtitleSize * 0.9
    const font = fontString(size, 500, family)
    const swatch = size * 0.85, abstandFeld = size * 0.4, abstandEintrag = size * 1.2, zeilenH = size * 1.45
    const breiten = s.legend.map((e) => swatch + abstandFeld + measure(e.label, font))
    // Die Jahreszahl oben rechts reicht nur über die ersten Kopfzeilen. Steht die Legende darunter, darf sie die
    // volle Breite nutzen – sonst bricht sie unnötig um und nimmt den Balken eine Zeile Platz.
    const unterDatum = !(s.showDate && p.dateTopRight) || y + size * 0.35 >= pad + p.dateSize * 1.05
    const legendeW = unterDatum ? contentW : textW
    const zeilen: number[][] = [[]]
    let x = 0
    breiten.forEach((b, i) => {
      if (x > 0 && x + b > legendeW) { zeilen.push([]); x = 0 }
      zeilen.at(-1)!.push(i); x += b + abstandEintrag
    })
    y += size * 0.35
    const items: NonNullable<StageLayout['legend']>['items'] = []
    zeilen.forEach((zeile, z) => {
      const gesamt = zeile.reduce((a, i) => a + breiten[i], 0) + abstandEintrag * (zeile.length - 1)
      let xi = s.titleAlign === 'center' ? (W - gesamt) / 2 : pad
      for (const i of zeile) { items.push({ x: xi, y: y + z * zeilenH, label: s.legend![i].label, color: s.legend![i].color }); xi += breiten[i] + abstandEintrag }
    })
    legend = { size, swatch, items }
    y += zeilen.length * zeilenH
  }
  if (title || subtitle || legend) y += pad * 0.5

  let date: StageLayout['date'] = null
  const headerH = y - pad
  if (s.showDate && p.dateTopRight) {
    // Vertikal am Kopfbereich ausrichten (Grundlinie)
    const baseline = pad + Math.max(p.dateSize * 0.85, Math.min(headerH, p.dateSize * 0.85))
    date = { x: W - pad, y: baseline, size: p.dateSize, anchor: 'end' }
    y = Math.max(y, baseline + p.dateSize * 0.35)
  }

  // Fußbereich: Quelle + Wasserzeichen
  let bottom = H - pad
  const wmOnBottom = s.watermarkEnabled && s.watermarkPosition.startsWith('bottom')
  const wmSize = Math.round(p.watermarkSize * s.watermarkScale)
  const capFont = fontString(p.captionSize, 400, family)
  let caption: StageLayout['caption'] = null
  if (s.source.trim()) {
    const wmW = wmOnBottom && s.watermarkPosition === 'bottom-right' ? measure(s.watermarkText, fontString(wmSize, 600, family)) + (s.watermarkLogo ? wmSize * 1.6 : 0) + pad * 0.5 : 0
    // Quellenangaben dürfen nicht abgeschnitten werden: bis zu drei Zeilen, in schmalen Formaten vier.
    const lines = wrapText(s.source, contentW - wmW, capFont, measure, W < 1200 ? 4 : 3)
    const lh = p.captionSize * 1.3
    caption = { x: pad, y: bottom - lines.length * lh + lh * 0.8, size: p.captionSize, lines, lineHeight: lh }
    bottom -= lines.length * lh + p.captionSize * 0.6
  } else if (wmOnBottom) {
    bottom -= wmSize * 1.2 + p.captionSize * 0.4
  }

  let watermark: StageLayout['watermark'] = null
  if (s.watermarkEnabled) {
    const isRight = s.watermarkPosition.endsWith('right')
    const isBottom = s.watermarkPosition.startsWith('bottom')
    watermark = {
      x: isRight ? W - pad : pad,
      y: isBottom ? H - pad : pad,
      size: wmSize,
      anchor: isRight ? 'end' : 'start',
      baseline: isBottom ? 'bottom' : 'top',
      logoSize: wmSize * 1.4,
    }
    if (!isBottom && !title && !subtitle) y = Math.max(y, pad + wmSize * 1.6)
  }

  if (s.showDate && !p.dateTopRight) {
    // Datum unten rechts über dem Fußbereich
    date = { x: W - pad, y: bottom - p.captionSize * 0.2, size: p.dateSize, anchor: 'end' }
    bottom -= p.dateSize * 1.0
  }

  const chart: Rect = { x: pad, y, w: contentW, h: Math.max(200, bottom - y) }
  return { width: W, height: H, padding: pad, title, subtitle, legend, chart, date, caption, watermark, labelSize: p.labelSize }
}

/**
 * Canvas-basierte Textmessung mit Cache. Der Cache wird geleert, sobald
 * Webfonts fertig geladen sind – sonst bleiben Maße der Fallback-Schrift stehen.
 */
/**
 * Misst Text über ein Canvas, mit Zwischenspeicher. `leeren()` verwirft alle Maße: Wer gemessen hat, bevor
 * die Schrift geladen war, hat die Maße der Ersatzschrift im Speicher. Das Ereignis „loadingdone“ leert
 * ihn zwar auch, kommt aber oft erst nach dem Promise von document.fonts.load – dann rechnet das Layout
 * mit alten Breiten, und ein Titel läuft unter die Jahreszahl.
 */
export function createMeasurer(): MeasureFn & { leeren: () => void } {
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
  const ctx = canvas?.getContext('2d') ?? null
  const cache = new Map<string, number>()
  // ctx.font zu setzen heißt, den Schrift-String neu zu parsen – teurer als das Messen selbst. Die Grafik misst je
  // Bild viele Texte in wenigen Schriften: nur setzen, wenn sie wechselt (Profil 10.12.2026: 0,6 s von 9 s).
  let schrift = ''
  const leeren = () => { cache.clear(); schrift = '' }
  if (typeof document !== 'undefined' && 'fonts' in document) {
    document.fonts.addEventListener('loadingdone', leeren)
    if (document.fonts.status === 'loading') document.fonts.ready.then(leeren)
  }
  return Object.assign((text: string, font: string) => {
    if (!ctx) return text.length * 10
    const key = font + '|' + text
    const c = cache.get(key)
    if (c !== undefined) return c
    if (font !== schrift) { ctx.font = font; schrift = font }
    const w = ctx.measureText(text).width
    if (cache.size > 20000) cache.clear()
    cache.set(key, w)
    return w
  }, { leeren })
}

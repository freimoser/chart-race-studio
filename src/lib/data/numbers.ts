/** Robustes Parsen von Zahlen in deutscher und englischer Schreibweise. */
export function parseNumber(v: string | number | null | undefined): number | null {
  if (v == null) return null
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  let s = String(v).trim()
  if (!s) return null
  s = s.replace(/\s| |'/g, '') // Leerzeichen / Apostroph als Tausendertrenner
  s = s.replace(/[€$£%]|EUR|USD/gi, '')
  if (!s) return null
  const hasComma = s.includes(',')
  const hasDot = s.includes('.')
  if (hasComma && hasDot) {
    // Letztes Trennzeichen ist das Dezimaltrennzeichen
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.')
    else s = s.replace(/,/g, '')
  } else if (hasComma) {
    // "1,234" könnte Tausender sein, "1,5" Dezimal. Heuristik: genau 3 Nachkommastellen und mehrere Gruppen => Tausender
    const parts = s.split(',')
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && parts[0].length > 0 && /^\d+$/.test(parts[0]) && parts[0].length <= 3 && false)) s = parts.join('')
    else s = s.replace(',', '.')
  } else if (hasDot) {
    const parts = s.split('.')
    // "1.234.567" => Tausenderpunkte
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && /^\d{1,3}$/.test(parts[0]) && parts[0] !== '0')) s = parts.join('')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export interface NumberFormatSettings {
  decimals: number
  thousands: boolean
  prefix: string
  suffix: string
  locale: string
  /** Große Zahlen kompakt (1,2 Mio.) */
  compact: boolean
}

// Ein Intl.NumberFormat anzulegen kostet in V8 ein Vielfaches des Formatierens selbst. Die Grafik formatiert
// in jedem Bild jede Zahl neu: ohne Zwischenspeicher 1,8 s Rechenzeit in den ersten neun Sekunden auf einem
// gedrosselten Telefon (Profil 10.12.2026). Die Einstellungen sind wenige, der Speicher bleibt klein.
const FORMATE = new Map<string, Intl.NumberFormat>()

export function formatValue(v: number, f: NumberFormatSettings): string {
  const schluessel = `${f.locale}|${f.decimals}|${f.thousands ? 1 : 0}|${f.compact ? 1 : 0}`
  let nf = FORMATE.get(schluessel)
  if (!nf) {
    nf = new Intl.NumberFormat(f.locale, formatOptionen(f))
    if (FORMATE.size > 64) FORMATE.clear()
    FORMATE.set(schluessel, nf)
  }
  const s = nf.format(v)
  // Präfix „+“ markiert Veränderungen; ein negativer Wert trägt sein Minus selbst (sonst „+-2 %“).
  const prefix = f.prefix === '+' && s.startsWith('-') ? '' : f.prefix
  return `${prefix}${s}${f.suffix}`
}

function formatOptionen(f: NumberFormatSettings): Intl.NumberFormatOptions {
  const opts: Intl.NumberFormatOptions = {
    minimumFractionDigits: f.decimals,
    maximumFractionDigits: f.decimals,
    useGrouping: f.thousands,
  }
  if (f.compact) {
    opts.notation = 'compact'
    opts.compactDisplay = 'short'
    opts.minimumFractionDigits = 0
    opts.maximumFractionDigits = Math.max(1, f.decimals)
  }
  return opts
}

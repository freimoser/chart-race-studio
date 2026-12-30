import type { LongRow, Period } from '../data/types'
import type { NumberFormatSettings } from '../data/numbers'

/** Alles, was ein Chart-Renderer braucht – unabhängig von React und Store. */
export interface ChartInput {
  periods: Period[] // inkl. Zwischenschritte, sortiert
  rows: LongRow[]
  names: string[]
  colors: Record<string, string>
  images: Record<string, string> // name -> Data-URL
  showImages: boolean
  imageScale: number
  width: number
  height: number
  topN: number
  fixedScale: boolean
  labelsPosition: 'inside' | 'outside'
  labelSize: number
  /** Säulen + Linie: Reihen der linken Achse als Säulen statt als Linien. */
  saeulen?: boolean
  /** Hinter jedem Wert die Veränderung seit dem ersten Wert der Reihe in Prozent. */
  veraenderungZeigen?: boolean
  /** Hinter jedem Wert der Anteil an der Summe aller Reihen in Prozent; geht vor `veraenderungZeigen`. */
  anteilZeigen?: boolean
  /** Line Race: Mindestbreite der Zeichenfläche als Anteil, Voreinstellung 0,45. Kleiner heißt mehr Platz für lange Namen. */
  minPlotAnteil?: number
  fontFamily: string
  theme: 'light' | 'dark'
  /** Achse, Hilfslinien und Schrift aus der Farbrichtung (src/lib/stageColors.ts, diagrammToene). */
  toene: { achse: string; gitter: string; teilung: string; text: string }
  numberFormat: NumberFormatSettings
  /** Nur Line: Kategorien auf der rechten Achse + deren Format und Achsentitel */
  secondaryAxis: string[]
  /** Nur Line: gestrichelte Reihen (geschätzte Werte) */
  gestrichelt?: string[]
  secondaryFormat: NumberFormatSettings
  primaryAxisLabel: string
  secondaryAxisLabel: string
  barRounding: number
  /** Nur Map: Kipppunkt einer divergierenden Skala (z. B. 50 bei Anteilen in Prozent) */
  divergingAt?: number
  divergingLabels?: [string, string]
  /** Dauer je Datum (Periode inkl. Zwischenschritt) in ms */
  tickDuration: number
}

export interface ChartHandle {
  /** Nur Bar (racing-bars): das Race-Objekt */
  kind: 'bar' | 'line' | 'map' | 'combo'
  /** Alle Datums-Strings in Reihenfolge */
  dates: string[]
  /** Zu einem Datum springen (Bar: mit Übergang, Line: sofort) */
  goTo: (index: number) => void
  /** Line und Map: kontinuierliche Position (Index mit Nachkommaanteil) */
  renderAt?: (t: number) => void
  play: () => void
  pause: () => void
  isRunning: () => boolean
  /** Aktueller Datums-Index */
  currentIndex: () => number
  onDateChange: (fn: (index: number, isLast: boolean) => void) => () => void
  svg: () => SVGSVGElement | null
  destroy: () => void
}

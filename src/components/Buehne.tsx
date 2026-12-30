import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Dataset } from '@/lib/data/types'
import type { ChartSettings } from '@/lib/settings'
import type { BrandId } from '@/lib/fonts'
import { formatById, type VideoFormat } from '@/lib/formats'
import { computeLayout, createMeasurer } from '@/lib/layout'
import { prepareChartInput } from '@/lib/chart/prepare'
import { createChart } from '@/lib/chart/create'
import type { ChartHandle, ChartInput } from '@/lib/chart/types'
import { usePreview, type PreviewController } from '@/lib/preview/controller'
import { BRAND_FONTS, ensureFontsLoaded } from '@/lib/fonts'
import { stageColors } from '@/lib/stageColors'
import { bandHoehe } from '@/lib/export/compose'
import { formatPeriod, periodForLabel } from '@/lib/data/dates'

const measure = createMeasurer()

interface BuehneProps {
  dataset: Dataset | null
  settings: ChartSettings
  brand: BrandId
  /** Steuert Abspielen und Position. Das Studio hat einen, jede Grafik in einem Artikel ihren eigenen. */
  controller: PreviewController
  /** Was ohne abspielbare Daten erscheint, im normalen Fluss statt auf der skalierten Bühne. */
  leer?: ReactNode
  /** Bekommt das fertige Chart, etwa für Prüfskripte. */
  onChart?: (h: ChartHandle) => void
  /** Ohne Schatten: in einem Artikel ist die Grafik Teil der Seite, kein Blatt auf einem Tisch. */
  flach?: boolean
  /** Eigenes Rechenformat statt des Videoformats aus den Einstellungen (Grafik in den Artikeln). */
  format?: VideoFormat
  /** Zusätzliche Vorgaben an das Diagramm, etwa mehr Platz für Namen in schmalen Rahmen. */
  diagramm?: Pick<ChartInput, 'minPlotAnteil'>
}

/**
 * Live-Vorschau in Zielauflösung, per CSS-Transform auf die verfügbare Fläche
 * skaliert. Layout-Berechnung ist dieselbe wie im Export (computeLayout).
 */
export function Buehne({ dataset, settings, brand, controller: preview, leer, onChart, flach, format: formatVorgabe, diagramm }: BuehneProps) {
  const format = formatVorgabe ?? formatById(settings.format)
  const family = BRAND_FONTS[brand].css
  const [fontsReady, setFontsReady] = useState(0)
  const wrapRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<ChartHandle | null>(null)
  const [scale, setScale] = useState(0.3)
  const snap = usePreview(preview)

  useEffect(() => { ensureFontsLoaded(brand).then(() => { measure.leeren(); setFontsReady((n) => n + 1) }) }, [brand])

  // fontsReady/brand erzwingen eine Neuberechnung, sobald Schriften geladen sind (Textmaße ändern sich)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => computeLayout(format, settings, measure, family), [format, settings, family, fontsReady])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const colors = useMemo(() => stageColors(settings.theme), [settings.theme, brand, fontsReady])

  const input = useMemo(
    () => (dataset && dataset.periods.length >= 2 && dataset.names.length > 0 ? { ...prepareChartInput(dataset, settings, layout.chart, layout.labelSize, family), ...diagramm } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataset, settings, layout.chart, layout.labelSize, family, diagramm?.minPlotAnteil],
  )
  // Schlüssel, bei dessen Änderung das Chart neu aufgebaut wird
  const inputKey = useMemo(() => (input ? JSON.stringify({ ...input, rows: input.rows.length, periods: input.periods.length, rowsHash: hashRows(input.rows) }) + settings.chartType : ''), [input, settings.chartType])

  const hatBuehne = input !== null
  // Skalierung an verfügbare Fläche
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      setScale(Math.min(r.width / format.width, r.height / format.height))
    })
    ro.observe(el)
    return () => ro.disconnect()
  // Die Bühne entsteht erst mit Daten; vorher steht der Leerzustand und es gibt nichts zu messen.
  }, [format.width, format.height, hatBuehne])

  // Chart-Lebenszyklus
  useEffect(() => {
    const container = chartRef.current
    if (!container || !input) { preview.detach(); handleRef.current = null; return }
    let cancelled = false
    const prevIndex = preview.getSnapshot().index
    const wasPlaying = preview.getSnapshot().playing
    preview.detach()
    handleRef.current?.destroy()
    handleRef.current = null
    container.innerHTML = ''
    const timer = setTimeout(() => {
      createChart(settings.chartType, container, input).then((h) => {
        if (cancelled) { h.destroy(); return }
        handleRef.current = h
        onChart?.(h)
        preview.attach(h, prevIndex, wasPlaying)
      })
    }, 120)
    return () => { cancelled = true; clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputKey, fontsReady])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => { preview.detach(); handleRef.current?.destroy() }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { preview.holdStart = settings.holdStart; preview.holdEnd = settings.holdEnd; preview.loop = settings.loopPreview }, [settings.holdStart, settings.holdEnd, settings.loopPreview])

  const dateLabel = input ? formatPeriod(periodForLabel(input.periods, snap.index), settings.dateTemplate) : ''
  const W = format.width, H = format.height

  if (!input && leer) return <div className="flex h-full w-full items-center justify-center p-2">{leer}</div>

  return (
    <div ref={wrapRef} className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div data-buehne style={{ width: W * scale, height: H * scale }} className={flach ? 'relative' : 'relative shadow-[0_10px_40px_-12px_rgba(0,0,0,.35)]'}>
        <div
          className="absolute left-0 top-0 origin-top-left select-none overflow-hidden"
          style={{ width: W, height: H, transform: `scale(${scale})`, background: colors.bg, color: colors.fg, fontFamily: family }}
        >
          {colors.band && <div aria-hidden className="absolute left-0 top-0 w-full" style={{ height: bandHoehe(H), background: colors.band }} />}
          {input && layout.title && (
            <div className="absolute" style={{ left: layout.title.align === 'center' ? 0 : layout.title.x, width: layout.title.align === 'center' ? W : undefined, top: layout.title.y, textAlign: layout.title.align, fontSize: layout.title.size, lineHeight: `${layout.title.lineHeight}px`, fontWeight: 700, whiteSpace: 'pre' }}>
              {layout.title.lines.join('\n')}
            </div>
          )}
          {input && layout.subtitle && (
            <div className="absolute" style={{ left: layout.subtitle.align === 'center' ? 0 : layout.subtitle.x, width: layout.subtitle.align === 'center' ? W : undefined, top: layout.subtitle.y, textAlign: layout.subtitle.align, fontSize: layout.subtitle.size, lineHeight: `${layout.subtitle.lineHeight}px`, fontWeight: 400, color: colors.muted, whiteSpace: 'pre' }}>
              {layout.subtitle.lines.join('\n')}
            </div>
          )}
          {input && layout.legend && layout.legend.items.map((e) => (
            <div key={e.label} className="absolute flex items-center" style={{ left: e.x, top: e.y, height: layout.legend!.size * 1.2, fontSize: layout.legend!.size, fontWeight: 500, color: colors.muted, whiteSpace: 'pre', gap: layout.legend!.size * 0.4 }}>
              <span style={{ width: layout.legend!.swatch, height: layout.legend!.swatch, borderRadius: layout.legend!.swatch * 0.2, background: e.color, flex: 'none' }} />
              {e.label}
            </div>
          ))}
          {layout.date && settings.showDate && (
            <div className="absolute tabular-nums" style={{ right: W - layout.date.x, top: layout.date.y - layout.date.size * 0.92, fontSize: layout.date.size, lineHeight: 1, fontWeight: 700, color: colors.date || undefined, opacity: colors.date ? 1 : 0.85 }}>
              {dateLabel}
            </div>
          )}
          <div ref={chartRef} className="absolute" style={{ left: layout.chart.x, top: layout.chart.y, width: layout.chart.w, height: layout.chart.h }} />
          {input && layout.caption && (
            <div className="absolute" style={{ left: layout.caption.x, top: layout.caption.y - layout.caption.size * 0.8, fontSize: layout.caption.size, lineHeight: `${layout.caption.lineHeight}px`, color: colors.muted, whiteSpace: 'pre' }}>
              {layout.caption.lines.join('\n')}
            </div>
          )}
          {input && layout.watermark && settings.watermarkEnabled && (
            <div
              className="absolute flex items-center"
              style={{
                [layout.watermark.anchor === 'end' ? 'right' : 'left']: layout.watermark.anchor === 'end' ? W - layout.watermark.x : layout.watermark.x,
                [layout.watermark.baseline === 'bottom' ? 'bottom' : 'top']: layout.watermark.baseline === 'bottom' ? H - layout.watermark.y : layout.watermark.y,
                gap: layout.watermark.size * 0.5,
                fontSize: layout.watermark.size,
                lineHeight: 1,
                fontWeight: 600,
                // Ohne Tabellenziffern wie im Export (Canvas) und in der Breitenmessung des Layouts; sonst stehen
                // die Bindestriche in „tiermedizin-in-zahlen.org“ breit und der Text wird länger als berechnet.
                fontFeatureSettings: 'normal',
                opacity: settings.watermarkOpacity,
                height: layout.watermark.logoSize,
              }}
            >
              {settings.watermarkLogo && <img src={settings.watermarkLogo} alt="" style={{ width: layout.watermark.logoSize, height: layout.watermark.logoSize, objectFit: 'contain' }} />}
              <span style={{ paddingBottom: layout.watermark.baseline === 'bottom' ? layout.watermark.size * 0.12 : 0 }}>{settings.watermarkText}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function hashRows(rows: { date: string; name: string; value: number }[]): number {
  let h = 0
  for (const r of rows) {
    const s = r.date + r.name + r.value
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  }
  return h
}

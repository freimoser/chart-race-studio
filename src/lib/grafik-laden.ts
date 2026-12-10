/**
 * Lädt die eingebetteten Grafiken (iframe mit data-src, scripts/build-artikel.mjs) erst, wenn ihr Rahmen
 * höchstens etwa eine halbe Bildschirmhöhe vom sichtbaren Bereich entfernt ist – nie vor dem load-Ereignis,
 * nie in den ersten 1,5 s und nur, wenn der Browser gerade Luft hat. Natives loading="lazy" lud schon ab gut 1.250 Pixeln Abstand jede Grafik der
 * Seite: Auf einem Telefon blockierten React, d3 und racing-bars dann bis zu 2 s den Hauptthread, während
 * der Leser noch den Einstieg las (Lighthouse 10.12.2026).
 *
 * Bis die Grafik zeichnet, liegt das Standbild sichtbar darunter; das iframe ist durchsichtig und wird
 * erst eingeblendet, wenn src/grafik/Grafik.tsx `data-bereit` am Rahmen setzt. So blitzt nie eine leere
 * weiße Fläche auf.
 */
const ABSTAND = '50% 0px'
/** Die ersten Sekunden gehören dem Text: vorher startet keine Grafik von selbst (ein Tippen lädt sofort). */
const RUHE_MS = 1500

function lade(f: HTMLIFrameElement) {
  const src = f.dataset.src
  if (!src || f.getAttribute('src')) return
  f.setAttribute('src', src)
}

/** Wenn der Browser gerade nichts zu tun hat (spätestens nach 2 s), sonst nach einem kurzen Takt. */
const imLeerlauf = (fn: () => void) => {
  if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 2000 })
  else setTimeout(fn, 200)
}

export function grafikenBeobachten(wurzel: ParentNode = document) {
  const rahmen = [...wurzel.querySelectorAll<HTMLIFrameElement>('iframe[data-src]')]
  if (!rahmen.length) return
  // Ohne IntersectionObserver (sehr alte Browser): einfach nach dem Laden der Seite setzen.
  if (typeof IntersectionObserver === 'undefined') {
    addEventListener('load', () => rahmen.forEach(lade), { once: true })
    return
  }
  const start = () => {
    const io = new IntersectionObserver((eintraege) => {
      for (const e of eintraege) {
        if (!e.isIntersecting) continue
        io.unobserve(e.target)
        imLeerlauf(() => lade(e.target as HTMLIFrameElement))
      }
    }, { rootMargin: ABSTAND })
    rahmen.forEach((f) => io.observe(f))
  }
  // Ein Tippen auf das Standbild lädt sofort (falls der Beobachter noch wartet).
  rahmen.forEach((f) => f.parentElement?.addEventListener('pointerdown', () => lade(f), { once: true }))
  const nachRuhe = () => setTimeout(start, Math.max(0, RUHE_MS - performance.now()))
  if (document.readyState === 'complete') nachRuhe()
  else addEventListener('load', nachRuhe, { once: true })
}

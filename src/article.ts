// Lädt das Stylesheet der Artikelseiten. Der Inhalt steht statisch im HTML,
// damit er ohne JavaScript und für Crawler im Quelltext steht.
import './article.css'
import './brand/rezept.css'
import { FEATURES } from '@/content/features'
import { starteEinwilligung } from '@/lib/consent'
import { grafikenBeobachten } from '@/lib/grafik-laden'

// Einwilligung für Google Analytics: nur wenn eine Messkennung konfiguriert ist. Der Pfad zur
// Datenschutzerklärung kommt aus dem Fußlink, der die Ordnertiefe schon richtig auflöst.
const datenschutz = document.querySelector<HTMLAnchorElement>('footer a[href$="datenschutz.html"]')?.getAttribute('href') ?? '/datenschutz.html'
starteEinwilligung(FEATURES.gaId, datenschutz)

// Neben dem Text (ab 75rem, article.css) steht das Inhaltsverzeichnis offen, darunter bleibt es zugeklappt.
const inhalt = document.querySelector<HTMLDetailsElement>('details.inhalt')
if (inhalt) {
  const breit = window.matchMedia('(min-width: 75rem)')
  const stelle = () => { inhalt.open = breit.matches }
  stelle()
  breit.addEventListener('change', stelle)
}

// Animierte Grafiken erst laden, wenn sie in die Nähe des Bildschirms kommen (scripts/build-artikel.mjs).
grafikenBeobachten()

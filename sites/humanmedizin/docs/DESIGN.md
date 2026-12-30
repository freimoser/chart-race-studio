# Design „Rezept“ – Vorgaben für Humanmedizin in Zahlen

Stand 31.12.2026. Farbrichtung `rezept` in `src/brand/tokens.css`, Gestaltung der Seiten in `src/brand/rezept.css`,
Diagrammfarben in `sites/humanmedizin/farben.ts`. Die Tiermedizin behält „klar“.

## Idee

Jede Arztpraxis kennt die Farben der Verordnungen: rosa Kassenrezept, blaues Privatrezept, grünes Rezept, gelbes
BtM-Rezept. Aus ihnen und der blauen Stempelfarbe entsteht die Palette, aus dem Vordruck die Form: Felder mit feinen
Linien, Beschriftung und Wert im selben Feld. Kein nachgebautes Formular, keine Kreuze, Herzen oder Stethoskope.

## Farben der Seite

| Rolle | Wert | Einsatz |
|---|---|---|
| Rezeptrosa | `#fad7df` | nur der Auftakt der Startseite und die Vorschaubilder |
| Streifen | `#f5b9c7` | oben an Seite und Grafik, das Kennzeichen der Marke |
| Formularlinie | `#eba9ba`, zart `#efcdd6` | Rahmen, Tabellen, Trennlinien |
| Blassrosa | `#fdf1f4` | Kästen, Tabellenkopf |
| Stempelblau | `#2c46c8`, dunkel `#1d2b86` | Links, Knöpfe, Zahlen; dunkel: Hauptüberschrift, Fuß |
| Tinte | `#1a1c3a`, zweite `#565a7a` | Text |
| Gelbtönung | `#fdf3d6` | nur Warnhinweise |

- Blau handelt oder ist eine Zahl. Rosa ist Fläche und Linie, nie Text und nie Knopf.
- Eine große Rosafläche je Seite, höchstens. Der Lesetext steht auf Weiß.

## Schrift und Form

- **IBM Plex Sans** (variabel, eine Datei) für alles. Grund: Großes I, kleines l und 1 sind verschieden, das zählt bei
  KIM, LDT, TI und IFA; die Ziffern sind gleich breit.
- Hauptüberschrift 700, Zwischenüberschrift 700, Kennzahl 600, Text 400. Keine Versalien in neuen Beschriftungen.
- Ecken 4 Pixel, Kennzahlfelder ohne Rundung und mit gemeinsamer Linie. Keine Schatten auf der Seite.

## Diagramme

| Name | Wert | feste Bedeutung in den Software-Grafiken |
|---|---|---|
| `BLAU` | `#2c46c8` | CompuGroup Medical |
| `GRUEN` | `#0a7d58` | medatixx |
| `ROSA` | `#ea6491` | Aufsteiger (Medical Office, tomedo, T2med) |
| `GELB` | `#e8a917` | vierte Reihe |
| `HELLBLAU`, `HELLGRUEN` | `#8ea6f5`, `#5fb894` | zweites Produkt derselben Gruppe |
| `VIOLETT` | `#7a3fa8` | nur ohne Blau in derselben Grafik |
| `GRAU` | `#a9abbd` | übrige |

- Farben nur aus `farben.ts`; `pruefe-konsistenz.mjs` meldet feste Farbwerte in `samples/index.ts`.
- Eine Farbe gehört zur Sache, nicht zum Rang. Höchstens vier Linien.
- Jahreszahl in Stempelblau, Streifen oben, Achsen und Hilfslinien zurückgenommen (`--chart-*`, `--stage-*`). Vorschau,
  eingebettete Grafik und Videoexport nehmen dieselben Werte.
- Geprüft mit dem Palettenvalidator (alle Paare, weißer Grund): Blau, Rosa, Grün, Gelb kleinster Abstand bei
  Farbsehschwäche ΔE 8,7 (Ziel 8). Bei Tritanopie, die selten ist, liegt er bei 7,4. Gelb hat 2,1:1 und Hellblau
  2,4:1 zum Grund, deshalb trägt jede Reihe immer Name und Wert.
- Neue Farbe: erst prüfen, dann in `farben.ts`, in die Studio-Palette „Rezept“ (`src/lib/palettes.ts`) und hierher.

## Nach einer Änderung

Standbilder (`scripts/grafik-standbilder.mjs`), Vorschaubilder (`scripts/og-bilder.mjs`) und bei neuen Markenfarben die
Icons (`npm run icons` aus `public/favicon.svg`) neu erzeugen, dann `check:mobil`, `check:grafiken` und Glätte.

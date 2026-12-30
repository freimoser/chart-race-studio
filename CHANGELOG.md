# Changelog

Alle nennenswerten Änderungen dieses Projekts. Format lose nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/).

## [Unveröffentlicht]

### Achsenwerte im Liniendiagramm nicht mehr angeschnitten (31.12.2026, Kern, betrifft beide Seiten)

- Der Platz links und rechts richtet sich nach dem breitesten Wert an der Achse, nicht nach dem größten Datenwert:
  Bei höchstens 803 rundet die Achse auf 1.000, und die „1“ fehlte. Betroffene Standbilder neu erzeugt.

### Farbrichtung „rezept“ für Humanmedizin in Zahlen (31.12.2026, Kern, betrifft beide Seiten)

- **Humanmedizin:** eigenes Design aus den Farben der ärztlichen Verordnungen: Stempelblau auf Rezeptrosa, IBM Plex Sans,
  Kennzahlen als Formularfelder, Fuß in Dunkelblau. Vorgaben: `sites/humanmedizin/docs/DESIGN.md`. Diagramme mit neuer,
  auf Farbsehschwäche geprüfter Palette (`sites/humanmedizin/farben.ts`), Streifen und Jahreszahl in Markenfarbe.
- **Tiermedizin:** Aussehen unverändert. Neues Profilfeld `palette` (Farbreihe im Studio, dort `freimoser`).
- **Eingebettete Grafik** nimmt Schrift und Farben der Seite statt immer „klar“. Rechts entfällt ein 15 Pixel breiter
  Streifen, den der Browser für einen Scrollbalken freihielt; Grafik und Standbild liegen jetzt genau übereinander.
- Achsen, Hilfslinien und Schrift im Diagramm sowie Jahreszahl und Streifen der Bühne kommen aus Tokens
  (`--chart-*`, `--stage-date-*`, `--stage-band`); ohne Tokens gelten die bisherigen Werte. Vorschaubilder nutzen die
  Schrift der Farbrichtung.
- Studio: gespeicherte Farbrichtung und Farbreihe werden einmalig auf die Vorgabe der Seite zurückgesetzt.

### Grafik- und Mobilprüfung gleichzeitig (31.12.2026, Kern, betrifft beide Seiten)

- `scripts/pruefe-grafiken.mjs` nutzt einen eigenen Chrome-Port (9370). Vorher teilte sie sich 9344 mit
  `pruefe-mobil.mjs`; liefen beide zugleich, brach die eine ab und die andere blieb hängen.

### Ansicht auf Telefon und Rechner (30.12.2026, Kern, betrifft beide Seiten)

- **Kopfzeile:** Auf dem Telefon bleibt beim Scrollen nur die Navigation stehen (48 statt 100 Pixel), im Querformat
  scrollt der Kopf ganz mit. Die Höhe steht in `--kopf-klebt` (`src/kopf.css`); Sprungziele und die Reiter im Studio
  richten sich danach. Die Reiter „Daten, Gestaltung, Export“ lagen vorher beim Scrollen unter der Kopfzeile.
- **Artikel:** Zwischenüberschriften haben Anker, dazu ein Inhaltsverzeichnis (ab vier Abschnitten): Telefon
  zugeklappt über der Grafik, ab 75rem offen links neben dem Text. Brotkrumen auf dem Telefon in einer Zeile.
- **Handgeschriebene Seiten und Datenformat** bekommen Anker und Inhaltsverzeichnis beim Bauen von selbst
  (`src/content/inhalt.ts`, eingesetzt in `vite.config.ts`); in den HTML-Dateien ist nichts zu tun.
- **Studio auf dem Telefon:** Eingabefelder mit 16 Pixeln Schrift, damit das iPhone beim Antippen nicht hineinzoomt,
  größere Kästchen und Regler. `check:mobil` meldet zu kleine Eingabefelder als Fehler.
- **Übersicht:** Sprungmarken zu den Themen. **Startseite:** „Artikel lesen“ ist ein Knopf.
- **Tabellen:** Ein Schatten am Rand zeigt, dass man waagrecht scrollen kann. Knöpfe im Einwilligungsbanner wieder 44 Pixel.
- `npm run check:mobil` misst jetzt sieben Breiten (320 bis 1440) parallel und meldet eine zu hohe klebende Kopfzeile.
  Eine einzelne Breite weiter mit `--breite 360`.

### Line Race: Anteil hinter dem Wert (28.12.2026, Kern, betrifft beide Seiten)

- Neues Feld `suggested.showShare` und Einstellung `showShare` („Anteil an der Summe in % hinter dem Wert“): Das Line
  Race schreibt hinter jeden Wert den Anteil an der Summe aller Reihen, etwa „803 (89 %)“, und lässt ihn mitlaufen.
  Nur verwenden, wenn die Reihen zusammen das Ganze ergeben. Voreinstellung aus, bestehende Grafiken bleiben gleich.
  Erster Einsatz: Tiermedizin, Datensatz `staatspruefungen-tiermedizin`.

### Inhaltsprüfung: Regeln aus dem SEO-Audit (23.12.2026, Kern, betrifft beide Seiten)

- `npm run check:content` prüft jetzt veröffentlichte Artikel zusätzlich: Abrufdatum im Abschnitt „Quelle und Methode“,
  Stand nicht vor dem letzten Abruf, kein doppelter Hauptsuchbegriff; Hinweis, wenn der erste Absatz keine Quelle
  nennt oder nur ein Datenstand statt eines Abrufdatums dasteht. Bei handgeschriebenen Seiten: `dateModified` gleich
  `dcterms.modified`, `sameAs` des Autors wie im Profil. Regeln in `scripts/lib/inhaltsregeln.mjs`, mit Tests.
- **Für die Humanmedizin offen:** `seiten/artikel/datenherkunft.html` nennt im Schema 2026-10-29, im Kopf 2026-12-15.

### Line Race: gestrichelte Reihen (23.12.2026, Kern, betrifft beide Seiten)

- Neues Feld `suggested.gestrichelt` (Liste von Reihennamen) und Einstellung `gestrichelt`: Diese Reihen zeichnet das
  Line Race gestrichelt, wie bisher nur Reihen der rechten Achse. Gedacht für geschätzte bzw. nicht amtlich gezählte
  Werte. Ohne Angabe ändert sich nichts. Erster Einsatz: Tiermedizin, Datensatz `tierkliniken-eigentum`.

### Balken: Schlussbild und Standbilder (15.12.2026, Kern, betrifft beide Seiten)

- **Bar Race, Sprung ans Ende:** `goTo` springt bei mehr als einem Schritt erst auf das Datum davor. racing-bars
  zeichnete Balken, die beim Sprung neu ins Bild kamen, mit dem Wert des Vordatums und ohne Übergang (Hauptgrafik der
  Humanmedizin: medatixx 5.555 statt 6.121). Betraf das Schlussbild eingebetteter Grafiken, die beim Laden noch nicht
  im Bild sind oder bei reduzierter Bewegung, und die Standbilder.
- **Standbilder:** `grafik-standbilder.mjs` fotografiert erst, wenn sich die Bühne nicht mehr ändert (vorher feste
  Wartezeit: überlappende Balken, Zwischenwerte). `cdp.foto` nutzt `captureBeyondViewport` nur noch, wenn das Element
  über den Bildschirm hinausragt; die kurze Größenänderung ließ Grafiken leer im Bild (Frauenärzte 16:9).
- Standbilder **beider** Seiten neu erzeugt (Humanmedizin 34, Tiermedizin 80) und stichprobenhaft angesehen.
  Glätteprüfung beider Seiten 0 Sprünge, Tests 83 und 107 bestanden.

### Diagramme: Achse und Datum (10.12.2026, Kern, betrifft beide Seiten)

- **Line Race, x-Achse:** Der Abstand der Beschriftungen richtet sich nach ihrer echten Breite. Bei Monatsreihen
  überlappten „Mär 2022“ und „Okt 2022“ sowie die letzten beiden Beschriftungen.
- **Kopf:** Der Platz für die Datumsanzeige oben rechts wird am Datumsmuster gemessen („Nov 2026“ statt „0000“).
  Ein Untertitel, der unter der Datumsanzeige beginnt (Hochformat mit zweizeiligem Titel), hat die volle Breite und
  wird nicht mehr abgeschnitten.
- Glätteprüfung beider Seiten: 0 Sprünge (je 29 Datensätze). Standbilder der Tiermedizin sind nicht neu erzeugt;
  bei Monats- oder Quartalsreihen dort `node scripts/grafik-standbilder.mjs` laufen lassen.
- `grafik-standbilder.mjs` läuft ohne `cwebp` (Windows): Chrome schreibt das WebP dann selbst; `cdp.foto` wählt das
  Format nach der Dateiendung.

### Gefunden werden (10.12.2026)

- **Kern, betrifft beide Seiten:** IndexNow. Je Seite ein Schlüssel `sites/<seite>/public/<schlüssel>.txt`;
  `scripts/indexnow.mjs` meldet nach jedem Deploy die Seiten mit lastmod der letzten 3 Tage an Bing (Index hinter
  ChatGPT-Suche und Copilot), Yandex, Seznam, Naver (`--alle` für alle). Schritt in beiden Deploy-Workflows,
  Fehler lassen die Seite online.
- **Kern, betrifft beide Seiten:** `indexnow.mjs` wartet, bis die Live-Sitemap dem Build (`dist/sitemap.xml`)
  gleicht. Beim Push in einen gh-pages-Zweig baut Pages erst danach; die alte Sitemap hatte keine neuen lastmod.
- **Betrifft Tiermedizin (Hinweis an den Tiermedizin-Chat):** Die in `docs/VERLINKUNG.md` seit dem 25.11. fällige
  Verlinkung zur Humanmedizin ist gesetzt: Fuß („Schwesterseiten“), Über-Seite „Wo es weitergeht“, llms.txt,
  `sameAs` der Person. Keine FleXChange-Nennung.
- Humanmedizin: `llms.txt` mit „Kurze Antworten“ aus den geprüften Startseiten-Fragen (nur live Artikel).

### Ladezeit und Ruckler (10.12.2026, Kern, betrifft beide Seiten)

- **Kern, betrifft beide Seiten:** Eingebettete Grafiken tragen ihre Adresse als `data-src`; `src/lib/grafik-laden.ts`
  setzt sie erst, wenn der Rahmen bis auf eine halbe Bildschirmhöhe herankommt, nach dem Laden der Seite, frühestens
  nach 1,5 s und im Leerlauf. Natives `loading="lazy"` lud ab gut 1.250 px Abstand jede Grafik und blockierte auf
  dem Telefon bis zu 2 s den Hauptthread. Das iframe blendet erst ein, wenn die Grafik zeichnet (`data-bereit`),
  bis dahin steht das Standbild. Handgeschriebene Seiten mit Grafik: `<iframe data-src=…>` ohne `loading`.
- **Kern:** `formatValue` und `formatPeriod` halten ihre `Intl`-Formatierer im Zwischenspeicher (vorher je Zahl und
  Bild neu angelegt, 1,8 s von 9 s Rechenzeit bei vierfach gedrosselter CPU); Textmessung setzt `ctx.font` nur beim
  Wechsel. Ausgabe unverändert.
- **Kern:** Hauptschrift der Farbrichtung wird vorgeladen (`<link rel="preload">`, grafik/export: Inter); für Manrope
  („signal“) gibt es jetzt eine maßgleiche Ersatzschrift wie für Inter. Layout-Shift der Humanmedizin-Übersicht
  0,24 → 0.
- Lighthouse mobil (lokal, Produktions-Build Humanmedizin): Artikel TBT 1.990 → 180 ms, Start 660 → 310 ms, CLS 0.
- Windows: `scripts/site.mjs` legt `sites/aktiv` als Junction an (Symlinks brauchen dort Adminrechte),
  `scripts/lib/cdp.mjs` findet Chrome/Edge unter Windows.

### SEO-Audit 26.11.2026 (Kern, betrifft beide Seiten)

- **Kern, betrifft beide Seiten:** Alternativtext der Standbilder nennt bei Zeitreihen zusätzlich den Verlauf der größten Reihe (Anfang, Höchststand). Dataset-Schema: Beschreibung aus dem Kachel-Text des Datensatzes statt aus dem Artikel, `datePublished`, `variableMeasured` als PropertyValue mit Einheit. Tippziele Brotkrumen (mobil) und Kapitel-Links der Startseite mindestens 44 px.

### Eine Kopfzeile für alle Seiten (26.11.2026)

- **Kern, betrifft beide Seiten:** Das Studio hatte einen eigenen Kopf (volle Breite, Name zweizeilig mit
  „Thomas Freimoser“, eigene Navigation, Auswahl der Design-Richtung) und startete mit „Klar (Inter)“ statt der
  Farbrichtung der Seite – beim Wechsel zwischen Artikel und Studio sprangen Breite, Schrift und Farben. Jetzt:
  - Markup aus einer Quelle, `src/content/kopf.ts` (Zeichen, Name, `PROFIL.navigation`), genutzt von
    `vite.config.ts` (alle statischen Seiten) und `src/App.tsx` (Studio). Die Wordmark-Komponente ist entfallen.
  - Aussehen aus einer Datei, `src/kopf.css`, eingebunden in `src/article.css` und `src/index.css`.
  - `html { scrollbar-gutter: stable }`, damit der zentrierte Kopf nicht um die Breite des Scrollbalkens springt.
  - Das Studio startet in der Farbrichtung der Seite (`PROFIL.marke`); die gespeicherte alte Wahl wird einmal
    verworfen (Store-Version 3). Die Auswahl der Design-Richtung steht jetzt unter „Gestaltung“.
  - Im Studio schalten „Studio“ und „Redaktionsplan“ die Ansicht um, ohne die Seite neu zu laden.
  Gemessen bei 1440 px: Höhe, Breite und Lage des Kopfes in Studio und Artikeln identisch (Humanmedizin 46,2 px,
  Tiermedizin 51,4 px mit Studio-Knopf), auf dem Handy ebenso; beide Builds, test:alle, mobil 320/360/414 grün.

### Humanmedizin ist live (25.11.2026)

- **Betrifft beide Seiten (Hinweis):** https://humanmedizin-in-zahlen.org ist live – DNS bei Cloudflare, GitHub Pages
  aus dem Repo `freimoser/humanmedizin-in-zahlen`, HTTPS erzwungen. Jeder Push auf `main` deployt jetzt **beide**
  Seiten wirklich (vorher wurde die Humanmedizin übersprungen); ein Fehler im Kern bricht also auch dort den Deploy.
- **Für den Tiermedizin-Chat:** Die Links Tiermedizin → Humanmedizin sind jetzt fällig (`docs/VERLINKUNG.md`: Fuß,
  Über-Seite „Wo es weitergeht“, llms.txt, `sameAs` in `profil.ts`). Die Regel „erst setzen, wenn sie live ist“ in
  `sites/tiermedizin/CLAUDE.md` ist damit erfüllt.

### Banner und Überschriften auf dem Handy (25.11.2026)

- **Kern, betrifft beide Seiten:** Tippziele der Navigation und der Brotkrumen auf dem Handy mindestens 44 px (vorher 36). Schema: Artikel, Datensätze und Katalog verweisen auf die Person nur noch per `@id` (Name, URL, sameAs); die vollständige Person mit Beschreibung, Beruf und – bei der Humanmedizin – `worksFor` steht auf `ueber-das-projekt.html` und im WebSite-Block der Startseite (`PROFIL.autor.extra`).
- **Kern, betrifft beide Seiten:** Einwilligungsbanner unter 640 px kompakter (kleinere Schrift, weniger Abstand, Knöpfe mindestens 44 px hoch); es deckte auf dem Handy bis zu 30 % des Bildschirms ab, jetzt rund 20 %. Text unverändert. Überschriften trennen kurze Wörter nicht mehr („Euro-pa“): `hyphenate-limit-chars: 10 6 4` in `src/article.css`; lange Komposita werden weiter getrennt, `check:mobil` ohne Überlauf auf beiden Seiten.

### Standbilder: Bildbeschreibung auch auf dem Handy (25.11.2026)

- **Kern, betrifft beide Seiten:** Das schmale Standbild (4:5, unter 560 px sichtbar) hatte `alt=""`; die Beschreibung trug nur das breite Bild, das auf dem Handy per `display:none` verschwindet. Damit fehlte sie genau dort, wo Google seit Mobile-First indexiert. `scripts/build-artikel.mjs` gibt jetzt beiden Bildern denselben Text (das CSS zeigt immer nur eins, Screenreader lesen ihn einmal). Gefunden im lokalen SEO-Audit der Humanmedizin.
- **Für den Tiermedizin-Chat:** Handgeschriebene Seiten mit Standbild ziehen das nicht automatisch mit – `sites/tiermedizin/seiten/artikel/tierarztketten-deutschland.html` hat am schmalen Bild noch `alt=""`.

### Favicon nicht mehr abgeschnitten (11.11.2026)

- **Kern, betrifft beide Seiten (Fehler):** `scripts/gen-icons.mjs` las beim abgerundeten Rechteck `rx=` als `x=`, die PNG-Icons (32, 96, Apple-Touch, ICO) waren links abgeschnitten. Für beide Seiten neu erzeugt (Humanmedizin mit OK des Nutzers vom 11.11.2026); `check:launch` vergleicht jetzt die Form des 96er-Icons mit dem SVG und blockiert den Deploy, wenn sie abweicht.

### SEO-Prüfung umgesetzt (09.11.2026)

- **Kern, betrifft beide Seiten:** Standbilder der eingebetteten Grafiken – `scripts/grafik-standbilder.mjs` fotografiert das Schlussbild jeder Grafik (16:9 und 4:5, WebP) nach `sites/<seite>/public/grafik-bild/`; `build-artikel.mjs` legt es mit Alternativtext (letzter Stand, größte Werte) unter das iframe. Ohne Bilder bleibt alles wie bisher. `check:content` meldet Grafiken ohne Standbild als Hinweis. Für Humanmedizin: `SITE=humanmedizin npm run build && npm run preview`, dann `SITE=humanmedizin node scripts/grafik-standbilder.mjs`, neu bauen.
- **Kern, betrifft beide Seiten:** Ersatzschrift „Inter Fallback“ mit Inters Maßen (`src/brand/tokens.css`), gegen das Springen beim Laden der Webfont (Lighthouse: Layout-Shift 0,238 auf einem Artikel). Nur die Marke `klar`.
- **Kern, betrifft beide Seiten:** Kennzeile über der Überschrift („Visite · Post“, „Archiv“, „Datenformat“) als `div.meta.kennzeile` statt Absatz – Antwortmaschinen nahmen sie als ersten Absatz. Dataset und DataCatalog mit `publisher` und, wenn im Profil gesetzt, `license`; Exkurse und Anleitungen ohne Dataset (`istBeispiel`). Brotkrumen der Übersicht (`beitrag/`) und des Studios (nur wo indexiert); Datenformat-Brotkrume heißt „Datenformat“ statt „Überblick“, TechArticle mit `publisher` und Bild. Startseite zeigt das Kennzahlenband auch schmal.
- **Kern, betrifft beide Seiten (Fehler):** `scripts/og-bilder.mjs` schnitt den ersten Satz nach „Mio.“ ab („Die Gemeinden nahmen 2025 rund 430 Mio.“); jetzt `ersterSatz()` mit Abkürzungen. `check:content` meldet Live-Artikel ohne Vorschaubild (fünf fehlten).
- **Tiermedizin:** Autor mit Hintergrund (Über das Projekt, Startseite, llms.txt, `jobTitle`, `knowsAbout`, `sameAs` freimoser.de), Datenlizenz CC BY 4.0 für die eigenen Tabellen (Datenherkunft #nutzung), Gehalt mit Entgeltatlas als zweiter Quelle und Tabelle nach Berufsjahren, Pferdekosten mit Abrechnungsfaktor aus dem AFC-Bericht als zweiter Quelle, Hundesteuer-Titel mit „Einnahmen“, Eigentümerbelege im Investoren-Artikel, VDH-Link im Blutgruppen-Artikel.

### Endlosschleife am Ende der Vorschau (29.10.2026)

- **Kern, betrifft beide Seiten (Fehler):** Lief eine Bar-Grafik (Startseite, Artikel, Studio) bis zum Ende, warf die Konsole „RangeError: Maximum call stack size exceeded“. `PreviewController.onEnd` hielt racing-bars an, solange der Zustand noch „playing“ war; racing-bars meldet beim Anhalten das letzte Datum erneut, das rief `onEnd` wieder auf. Jetzt wird der Zustand vor dem Anhalten gesetzt (`src/lib/preview/controller.ts`), Test `src/test/preview.test.ts` (schlägt ohne die Korrektur mit demselben RangeError fehl). Die Grafik sah man nicht stocken, die Konsole aber lief voll.

### Kleine Handys (320 px) (29.10.2026)

- **Kern, betrifft beide Seiten (Fehler):** Überschriften mit langen Komposita („Praxisverwaltungssysteme“) schoben Seiten auf 320 px breit – `h1, h2, h3` jetzt mit `hyphens: auto` und `overflow-wrap: break-word` (`src/article.css`). Die Speicher-Tabelle der Datenschutzerklärung steht in einem eigenen Scrollbereich. Humanmedizin: alle Seiten auf 320, 360 und 414 px ohne Überlauf.

### Kürzungsprüfung `check:kuerzung` (29.10.2026)

- **Kern, betrifft beide Seiten:** `scripts/pruefe-kuerzung.mjs` (`npm run check:kuerzung`, gegen den Entwicklungsserver der Seite) lädt jeden Beispiel-Datensatz in 4:5, 1:1, 16:9 und 9:16 und meldet jeden Bühnentext, der mit „…“ abgeschnitten wird. Humanmedizin: alle 23 Datensätze ohne Kürzung.
- **Für den Tiermedizin-Chat (nicht geändert, Inhalte gehören dir):** Stand 29.10.2026 kürzt die Bühne bei 11 Datensätzen, meist Reihennamen in 9:16 – `tieraerzteschaft-deutschland` („Praxisinhaber:inn…“, „Angestellte in Pra…“, „Außerhalb von Pr…“, „Hunde und Kat…“), `tierarztmangel-2000` (Untertitel in 4:5 und 1:1), `praxisschwerpunkte` (Reihenname und Quellenzeile in 9:16), `fachtieraerzte`, `heimtiere-alle`, `hunderassen`, `online-handel`, `online-handel-2005`, `tierarzneimittel`, `blutbank-uk` (je ein Reihenname in 9:16), `ketten-eigentuemer` (Quellenzeile in 9:16). Aufruf: `SITE=tiermedizin STUDIO_URL=http://localhost:5173/studio/ npm run check:kuerzung`.

### Studio behält seine h1 (29.10.2026)

- **Kern, betrifft beide Seiten (Fehler):** Die vorgerenderte Studio-Seite hat eine `h1`; sobald React lud, ersetzte die App sie ohne eigene Überschrift. Jetzt eine `sr-only`-`h1` „Studio für animierte Diagramme“ in der Studio-Ansicht – für die Tiermedizin, wo das Studio indexiert ist, auch für Google. Layout unverändert.

### Datumsformat: „Mär“ statt „3är“ (29.10.2026)

- **Kern, betrifft beide Seiten (Fehler):** `formatPeriod` ersetzte die Platzhalter nacheinander; `\bM\b` traf dann das M im schon eingesetzten „Mär“/„März“ und machte „3är 2022“ (in Grafik und Video bei jedem März mit den Formaten „MMM YYYY“ und „MMMM YYYY“). Jetzt ein einziger Durchgang, mit Test. Glätteprüfung beider Seiten: 0 Sprünge. Neue Startkonfiguration `dev-tier-5189` (Tiermedizin-Studio ohne `site.mjs`, stört einen laufenden Humanmedizin-Server nicht).

### Vier Artikel vorab online: 17, 18, 20, 25 (05.11.2026)

- **Tiermedizin:** Schäferhund, Hunderassen, Tierärzte je Bundesland, Ausgaben für Haustiere nach Faktencheck vorab online (Abrufdaten, Links auf nicht-live Artikel ersetzt, „Kammermitglieder“, 23 statt 24 Jahre). Artikel 25 nutzt den neuen lückenlosen Datensatz `heimtiermarkt-2005` (Bar Race 2005–2025) statt `heimtiermarkt` (Lücken, bleibt unverändert), nennt den Gesamtumsatz 6.990 Mio. Euro; Suchbegriff-Dublette mit 26 entfernt. Links aus 02, 04, 36.

### Hundesteuer: Halbjahr 2026 ergänzt (05.11.2026)

- **Tiermedizin:** Artikel 35, Dateninfo `hundesteuer` und Post-Text 35: erstes Halbjahr 2026 plus 1,9 Prozent (Destatis 71211-0003), damit „Ende des Booms?“ nicht schief steht.

### Cookie-Banner: Ablehnen und Zustimmen gleich gestaltet (05.11.2026)

- **Kern, betrifft beide Seiten:** „Nein danke“ hat jetzt dieselbe Gestaltung wie „Einverstanden“ (`src/components/Consent.tsx`, `src/lib/consent.ts`), damit Ablehnen so einfach und sichtbar ist wie Zustimmen (Orientierungshilfe der Datenschutzkonferenz).

### Neue Ratgeber (05.11.2026)

- **Tiermedizin:** Auswertung `/beitrag/blutspende-hund` (Voraussetzungen, Ablauf, Rechtslage, Hochrechnung Bedarf; Grafik blutbank-uk) und `/beitrag/tierarztkosten-pferd` (GOT-Sätze, Faktor, Notdienst, Wegegeld; ersetzt die Weiterleitung). Artikel 33: falscher Satz „nie weniger“ korrigiert (§ 5 GOT erlaubt Abweichung nach Vereinbarung). Links aus 01, 24, 33, 34, 36, Tierarztkosten-Inflation.

### Post 39: Reitsport verliert Mitglieder (04.11.2026)

- **Tiermedizin:** Datensatz `reitsport` (DOSB 2008–2025, eine Linie, Rohdatei `ds30`), Artikel `/beitrag/reitsport-mitglieder` vorab online, Post-Text, Datenherkunft; Links aus Artikel 24, 31 und 37.

### Post 37: Pferdeschlachtungen minus 80 Prozent (04.11.2026)

- **Tiermedizin:** Datensatz `pferdeschlachtungen` (Destatis ab 1993, Eurostat 1991–1992, eine Linie, Rohdatei `ds29`), Artikel `/beitrag/pferdeschlachtungen-deutschland` vorab online, Post-Text, Datenherkunft; Links aus Artikel 24 und 31.

### Post 35: Hundesteuer – kein Plus mehr (04.11.2026)

- **Tiermedizin:** Datensatz `hundesteuer` (Destatis 71211-0001, 1999–2025, eine Linie, Rohdatei `ds28`), Artikel `/beitrag/hundesteuer-deutschland` vorab online, Post-Text, Datenherkunft; Links aus Artikel 01 und 03.

### Post 36: Welche Hunde Universalspender sind (04.11.2026)

- **Tiermedizin:** Karussell `karussell-universalspender` (5 Bilder: DEA 1 negativ je Rasse, Durchschnitt/Deutschland, VDH-Welpen, warum die Blutgruppe zählt), Artikel `/beitrag/blutgruppe-hund-universalspender` vorab online, Post-Text; Link aus Artikel 34. Serie Tierblutspende Teil 2.

### Post 27: Arzneimittel – Heimtiere und Pferde überholen die Nutztiere (29.10.2026)

- **Tiermedizin:** Datensatz `tierarzneimittel` (BfT 2005–2025, zwei Linien, Euro je Tierart berechnet, Rohdatei `ds27`), Artikel 27 überarbeitet (Zeitreihe statt Einzelwert; „Kleintier“ = Heimtiere und Pferde) und vorab online, Post-Text, Datenherkunft.

### Post 34: Großbritannien hat eine Blutbank für Hunde (29.10.2026)

- **Tiermedizin:** Datensatz `blutbank-uk` (Pet Blood Bank UK, GJ 2015–2025, drei Linien, Mindestwerte aus den Trustees' Reports, Rohdatei `ds26`), Artikel `/beitrag/blutbank-hund-grossbritannien` vorab online, Post-Text, Datenherkunft; Links aus Artikel 01 und 27. Auftakt der Serie Tierblutspende.

### Post 26: Online überholt das Zubehör, das Futter noch nicht (28.10.2026)

- **Tiermedizin:** Datensatz `online-handel` (4 Linien 2013–2025: Online, Katzen-, Hundefutter, Zubehör im Laden), Artikel 26 vorab online (Gegenprobe NielsenIQ), Links aus Artikel 01 und 03, Post-Text, Datenherkunft.
- **Tiermedizin:** Show-Version `online-handel-2005` (2005–2025) als zweite Grafik im Artikel 26: Laden 2005–2010 aus IVH-Zahlen und Veränderungsraten, Online 2005–2012 gerechnet und geglättet (bvh/TNS 2010 verkettet, zooplus Deutschland, Andocken an 400 Mio. 2013), Rohdatei `ds25`, in `datensaetzeOhnePost`. Post-Text mit Ausblick 2026.

### Post 33: Was das Pferd beim Tierarzt kostet (27.10.2026)

- **Tiermedizin:** Datensatz `got-pferd` (GOT-Sätze für acht Pferde-Leistungen 1999–2025 als Index gegen die Verbraucherpreise, Bar Race), Artikel `/beitrag/got-gebuehren-pferd`, Post-Text, Datenherkunft; Links aus Artikel 24, 31 und Tierarztkosten.

### Dataset-Schema erweitert (26.10.2026)

- **Kern, betrifft beide Seiten:** Das Dataset-Schema jedes Artikels trägt jetzt `inLanguage`, `isAccessibleForFree`, `keywords` (aus `suchbegriffe`) und `includedInDataCatalog` (die Datenherkunft der Seite). Neues Profilfeld `datenLizenz` (URL der Lizenz, beide Seiten noch leer): Erst wenn der Herausgeber eine Lizenz festlegt, steht `license` im Schema – die Google-Datensatzsuche warnt ohne.

### Vorschaubilder für handgeschriebene Seiten (26.10.2026)

- **Kern, betrifft beide Seiten:** `scripts/og-bilder.mjs` erzeugt beim Lauf ohne Slugs auch Karten für die Seiten aus `PROFIL.seiten` (`public/og/<pfad>.png`, Titel und Unterzeile aus og:title/og:description). Der Build nimmt sie, wenn die Seite kein eigenes og:image hat, mit dem Seitentitel als Bildtext; sonst wie bisher die Standardkarte. Tiermedizin: Build byte-gleich, bis dort `og-bilder.mjs` läuft.

### llms-full.txt mit Säulenseiten (26.10.2026)

- **Kern, betrifft beide Seiten:** Neues Profilfeld `llmsVollSeiten`: handgeschriebene Seiten, deren Text (als schlichtes Markdown mit vollen Links) vor den Artikeln in `llms-full.txt` steht. Tiermedizin `[]` – Ausgabe byte-gleich; Humanmedizin: Säulenseite Praxisverwaltungssysteme und Glossar.

### Mobilprüfung prüft den Server (26.10.2026)

- **Kern, betrifft beide Seiten:** `scripts/pruefe-mobil.mjs` bricht mit Exit 2 ab, wenn unter `--basis` nicht die Marke der Seite steht. Vorher maß sie still einen fremden Entwicklungsserver auf :5173 und meldete dessen Überläufe.

### SEO/GEO-Runde (26.10.2026)

- **Kern, betrifft beide Seiten:** Startseite trägt `dateModified` im WebSite-Schema (jüngstes Artikeldatum, dieselbe Quelle wie das lastmod der Sitemap, jetzt als `NEUESTER` in `vite.config.ts`).
- **Kern, betrifft beide Seiten:** Neues Profilfeld `start.faq` (Frage, Antwort, Slug): Abschnitt „Häufige Fragen“ auf der Startseite plus FAQPage-Schema, nur für live Artikel, Linktext = Artikeltitel. Humanmedizin: `faq: []`, Startseite unverändert.
- **Kern, betrifft beide Seiten:** Person-Schema von Autor (Artikel) und Herausgeber (Startseite) trägt `@id` = `/ueber-das-projekt.html#<name>`, wie die AboutPage beider Seiten – eine Entität statt drei.
- **Kern, betrifft beide Seiten:** Artikelseiten mit Brotkrumen (Start › Alle Artikel › Kapitel › Artikel), sichtbar über der Meta-Zeile und als `BreadcrumbList`; Kapitel = Anker der Übersicht (`#<arc>` bzw. `#mehr`).
- **Kern, betrifft beide Seiten:** Studio-Vorabinhalt für Crawler um „Was das Studio kann“ ergänzt (Diagrammarten, Formate, Import, Kosten); WebApplication-Schema mit `featureList` und Autor-`@id`. Auf der Humanmedizin bleibt das Studio noindex.
- **Kern, betrifft beide Seiten:** Zitiervorschlag im Kasten unter jedem Artikel (Autor, Jahr, Titel, Seite, Stand, Adresse ohne .html), nur mit bekannter Seitenadresse.
- **Kern, betrifft beide Seiten:** Artikelübersicht: CollectionPage mit `dateModified` (jüngster Artikel) und `url`.
- **Kern, betrifft beide Seiten:** `og:image:alt` für Artikelbilder (Titel – Seitenname) und für das Standardbild (Marke: Unterzeile aus `PROFIL.og.text`).
- **Kern, betrifft beide Seiten:** Startseite mit `DataCatalog`-Schema: alle freigegebenen Datensätze der live Artikel, je mit Zeitraum, Quelle, Artikel-URL und CSV.
- **Kern, betrifft beide Seiten:** Article-Schema mit `isPartOf` (WebSite) und `publisher` (dieselbe Person wie der Autor).
- **Tiermedizin:** Artikel 32, Einstieg korrigiert: 2011 war es rund dreimal so viel (nicht „67 Prozent mehr“).
- **Tiermedizin:** acht Fragen (Tierärzte, Praxen, Haustiere, Frauenanteil, Kosten, Ketten, Mangel, Gehalt), Zahlen wörtlich aus den Artikeln.

### Datenschutzerklärung ergänzt (26.10.2026)

- **Kern, betrifft beide Seiten:** `scripts/build-legal.mjs` nennt jetzt die Grundlage der Übermittlung in die USA (EU-US Data Privacy Framework für GitHub, Google, Cloudflare), alle Einträge im Browser-Speicher als Tabelle mit Zweck, Dauer und § 25 Abs. 2 Nr. 2 TDDDG, die GA-Cookies mit Laufzeit, einen Abschnitt „Kontakt per E-Mail“, das Widerspruchsrecht nach Art. 21 DSGVO gesondert, die Aufsichtsbehörde mit Anschrift, Pflicht zur Bereitstellung und automatisierte Entscheidungen sowie den Stand. `check:launch` meldet als Blocker, wenn eine dieser Angaben fehlt oder ein im Code genutzter Speicher-Schlüssel nicht im Text steht.

### Konsistenzprüfung der Daten (22.10.2026)

- **Kern, betrifft beide Seiten:** `npm run check:daten` führt `sites/<seite>/scripts/pruefe-konsistenz.mjs` aus, falls die Seite eine hat (Tiermedizin noch nicht). CSV-Leser mit Anführungszeichen als `scripts/lib/csv.mjs` für alle Datensatz-Skripte.
- **Humanmedizin:** Prüfung Rohdaten ↔ Datensätze, kurze ↔ lange Fassung, Herstellersummen und aller zitierten Kennzahlen in Artikel, Post, Datenherkunft und Dateninfo. Stand: keine Fehler.

### Farblegende im Bar Race, klare Herstellerfarben in den PVS-Races (21.10.2026)

- **Kern, betrifft beide Seiten:** Neue Einstellung `legend` (aus `suggested.legende` eines Datensatzes): Farbfeld plus Text unter dem Untertitel, in Vorschau (`Buehne.tsx`), eingebetteter Grafik und Video-Export (`compose.ts`) gleich gezeichnet, umbrochen nach Breite. Ohne Legende ändert sich am Layout nichts; die Tiermedizin ist unverändert.
- **Legende nutzt die volle Breite**, sobald sie unter der Jahreszahl oben rechts steht: in 4:5 und 1:1 eine statt zwei Zeilen, mehr Höhe für die Balken.
- **Humanmedizin:** Statt vieler kaum unterscheidbarer Blau- und Grüntöne eine Farbe je Gruppe – CompuGroup Medical blau, medatixx grün, Medical Office/tomedo/T2med orange, übrige grau – mit Legende. Palette mit dem Validator geprüft (Farbsehschwächen, Kontrast hell und dunkel).

### Humanmedizin: zweites PVS-Race ab 2007, Momentaufnahmen 1997–2005 (21.10.2026)

- **Kern, betrifft beide Seiten:** Die Studio-Links „Datenformat“ (Kopf, Datenpanel, leere Bühne) nehmen jetzt `PROFIL.datenformatUrl` statt `datenformat/`; auf der Humanmedizin führen sie zur Schwesterseite statt ins Leere. Tiermedizin unverändert.
- **Neuer Datensatz `pvs-installationen-2007`** (30 Arztsysteme 2007–2025, im Video 20 Zeilen). Vor 2007 fehlen Systemlisten für 2001–2004 und 2006, darum nicht ab 2000 (Entscheidung Nutzer). 2008–2012 zwischen Teilbelegen (2009, 2010, 2011) gerechnet, 8 Anbieterwerte 2011 als Annahme; 249 von 570 Werten gerechnet, sichtbar 46 %.
- **Momentaufnahmen 1997, Mitte 2000 und 2005** als Tabelle im Artikel zu Post 1 (DOS- und Windows-Zeilen addiert und markiert).
- **Fehler behoben:** Der CSV-Leser im Humanmedizin-Generator zerlegte Felder mit Komma in Anführungszeichen falsch; S3-Win fehlte deshalb im Datensatz `pvs-installationen`. Jetzt 28 statt 27 Systeme, 113 gerechnete Werte; Summen und Anteile in Artikel, Leitartikel, Datenherkunft und Post-Entwurf nachgezogen (CGM 50 → 32 Prozent statt 51 → 33).

### Zwei Seiten in einem Repo: Humanmedizin in Zahlen (20.10.2026) – betrifft beide Seiten

- **Aufbau:** Der Kern (`src/`, `scripts/`, `vite.config.ts`) ist gemeinsam, alles Seitenspezifische liegt unter `sites/<seite>/` (Profil, Inhalte, Datensätze, Rohdaten, `public/`, eigene Skripte). `SITE=…` bzw. die Datei `.seite` wählt die Seite. Erklärt in `docs/ARCHITEKTUR.md`, Regeln für beide Chats in `CLAUDE.md`, für andere KIs in `AGENTS.md`.
- **Tiermedizin unverändert:** Inhalte nach `sites/tiermedizin/` verschoben, Texte der Rahmenseiten wortgleich ins Profil übernommen. Build gegen den Stand vorher verglichen: alle HTML-Seiten, Sitemap, llms.txt, Feed, CSV und Grafikdaten byte-gleich.
- **Pfade, die sich geändert haben:** `src/content/artikel/` → `sites/tiermedizin/content/artikel/`, `src/content/roadmap.ts` → `sites/tiermedizin/content/roadmap.ts`, `src/samples/` → `sites/tiermedizin/samples/`, `data/raw/` → `sites/tiermedizin/data/raw/`, `public/` → `sites/tiermedizin/public/`, `docs/linkedin/`, `docs/DATASETS*.md`, `docs/REDAKTION.md`, `docs/KEYWORD-RECHERCHE.md` → `sites/tiermedizin/docs/`, Handgeschriebene Seiten → `sites/tiermedizin/seiten/`. `npm run daten` statt `node scripts/build-samples.mjs`. Helfer `stuetze`, `lueckenlos`, `kette` jetzt in `scripts/lib/reihen.mjs`.
- **Neu: sites/humanmedizin/** – Profil (Farbrichtung „signal“), Rechtsangaben, Redaktionsplan Visite 1 (Praxissoftware, Hersteller, Schnittstellen, Praxen), Leitartikel „Praxisverwaltungssysteme in Deutschland“, Über-Seite mit offenem Interessenkonflikt (FleXChange Medical), Datenherkunft.
- **Deploy:** `deploy-humanmedizin.yml` schiebt den Build in das Repo `humanmedizin-in-zahlen` (Pages), sobald `HUMAN_SITE_URL` gesetzt ist. CI baut beide Seiten.
- **Verlinkung** zwischen Tiermedizin, Humanmedizin und FleXChange: `docs/VERLINKUNG.md`.

### Pferde-Post und korrigierte BTK-Summen (16.10.2026)

- **Fachtierarzt-Daten 2020 und 2021:** 2020 war nicht „leer“, die Tabellen liegen im BTK-PDF nur als Grafik vor; abgelesen und eingetragen (z. B. Pferde 688, Kleintiere 1.276). 2021 hat die Kammer Nordrhein die Zeilen 13–27 in der Reihenfolge von 2020 gemeldet; Bundeswerte umgeordnet, nicht geschätzt (Pferde 649 → 705, Öffentliches Veterinärwesen 1.740 → 1.850, Kleintiere 1.181 → 1.309). Folge: Das Pferd überholt das Rind bei den Fachtiteln schon 2021, nicht erst 2022. Artikel 12–15, Dateninfo und DATASETS angeglichen.
- **Post 24 neu gefasst: „Die Großtierpraxis wird zur Pferdepraxis“.** Neuer Datensatz `pferde-nutztiere` (reine Pferde- gegen reine Nutztierpraxen, 2010–2025), Artikel unter `/beitrag/pferdepraxis-nutztierpraxis` (ersetzt den Entwurf „Was aus der Nutztierpraxis geworden ist“, der nie online war), Post-Text `docs/linkedin/post-24-pferdepraxis.md`. Seit 2021 gibt es mehr reine Pferde- als reine Nutztierpraxen (827 zu 768).
- **Rückrechnung 2010–2018** in die Kategorien ab 2019 (`scripts/build-pferde-rueckrechnung.mjs` → `data/raw/ds21-pferde-nutztiere.json`): Brücke am Bruch 2018/2019, Pferde über die Fachtierarzt-Titel fortgeschrieben, Spanne aus zwei Gegenvarianten; in allen Varianten liegen die Nutztiere bis 2020 vorn. Als gerechnet benannt in Rohdatei, Dateninfo, Artikel, DATASETS und Post.
- **BTK-Summen korrigiert:** Die Summenspalte von Tab. 2 passt 2019 (alle sieben Praxisarten), 2020 (Pferde) und 2024 (alle sieben, Rheinland-Pfalz doppelt gezählt) nicht zu den 17 Kammerspalten. Neu summiert, z. B. Pferde 2019 744 statt 693, Kleintiere 2024 5.953 statt 6.241. Die frühere Deutung „Mehrfachantworten 2024“ war falsch. Artikel 02, 16, 24 und 29 sowie Dateninfo „Praxisschwerpunkte“ nachgezogen; 2021–2023 und 2025 nachgerechnet und stimmig.

### Kennzahlen am Rand (15.10.2026)

- **Übersicht und Startseite** nutzen auf breiten Bildschirmen (ab 1200 px) den Leerraum neben der Textspalte: links sechs Kennzahlen „Tierärzte und Praxen“, rechts sechs „Tiere, Markt und Geld“, jede ein Link auf ihren Artikel, mitlaufend, wenn die Leiste ganz in den Bildschirm passt (Wunsch Nutzer). Schmaler zeigt die Übersicht dieselben Kacheln als wischbares Band unter dem Vorspann; die Startseite bleibt auf dem Telefon unverändert.
- **Eine Wahrheit:** Die Kennzahl steht im Kopf ihres Artikels (`kennzahl:`), und der Build bricht ab, wenn der Artikel den Wert nicht (mehr) enthält (Gegentest gemacht).

### SEO- und GEO-Prüfung in vier Durchläufen (14.10.2026)

- **`llms-full.txt` vollständig:** Der Erzeuger las nur nummerierte Artikeldateien; Gehalt, Nachfolge, Überstunden, Tierarztkosten, Oktoberfest und Weltkarte standen dort als leere Überschrift. Jetzt alle 15 Live-Artikel im Volltext (ohne `::grafik`-Zeilen); `check:launch` bricht ab, wenn ein Artikel darin ohne Text steht (Gegentest gemacht).
- **`dateModified` nie vor `datePublished`:** Bei zwei Ketten-Artikeln lag der Stand vor dem Erscheinen. Schema, `article:modified_time`, Sitemap-`lastmod` und Feed nehmen jetzt das spätere der beiden Daten; sichtbar bleibt „Stand“ das Prüfdatum.
- **Interne Links:** Frauenanteil, Katzen oder Hunde und Niedergelassene hatten nur zwei eingehende Links; vier Links im Text ergänzt, jetzt überall mindestens drei.
- **Schema an sichtbaren Text angeglichen:** FAQ „Seit wann kaufen Investoren …“ und Überschrift der Ketten-Liste; Article-Bild auf Datenherkunft und Ketten-Liste.
- **Quellen mit Abrufdatum** in fünf älteren Artikeln (IVH und BTK am 14.10. live gegen die zitierten Zahlen geprüft, BTK-Geschlechterstatistik laut Rohdaten 2.10.).
- **Werkzeuge:** `check:launch` meldet fehlendes `og:image` nur noch mit `VITE_SITE_URL` (lokal waren es 30 Fehlalarme); Redaktionsplan Post 22 verweist auf Post 5; Keyword-Recherche auf Stand 14.10.; Lint ohne Warnungen.
- **Geprüft ohne Befund:** 60 externe Links, Weiterleitungen (http, www, github.io, Schrägstrich), robots.txt, Canonical, noindex der Hilfsseiten, Bildmaße und Lazy Loading, `lang`, ein H1 je Seite, Ladegewicht.

### Gehalt angestellter Tierärzt:innen (14.10.2026)

- **Karussell und Artikel** `/beitrag/gehalt-tierarzt`: Bruttostundenlohn nach Berufsjahren (Median, Jensen et al. 2026, Tabelle 3 vollständig im Artikel), Vertrag gegen tatsächliche Stunden, Vergleich mit dem Ärztetarif (TV-Ärzte/VKA ab 8/2025, mit der Formel der Studie umgerechnet: 32,36 €) und Mindestlohn, Lohn- und Preisentwicklung 2020–2025 aus Destatis-Jahresraten (Löhne +23,1 %, Preise +21,9 %, Tierärzt:innen +19 %). Post-Text `docs/linkedin/post-gehalt.md`, Abschnitt in der Datenherkunft, Querverweise aus drei Artikeln.
- **Monatswerte statt Stundenlohn (Wunsch Nutzer):** Karussell, Reels und Artikel zeigen das Monatsbrutto bei Vollzeit (Umkehrung der Studienformel) und ein Netto-Beispiel (Steuerklasse I, ohne Kinder, ohne Kirchensteuer, Stand 2025; Lohnsteuer aus dem BMF-Lohnsteuerrechner 2025, Sozialabgaben mit den Sätzen 2025; Versorgungswerk laut Rechner-Erläuterung als rentenversichert). Einstieg 3.701 € brutto, 2.441 € netto; Ärzt:innen 5.610 € / 3.438 €. Die Programmierschnittstelle des BMF ist nur für Programmtests erlaubt und wurde nicht genutzt.
- **Doppelpost:** Datensatz `gehalt-preise` (Tierarztpreise +39 %, Verbraucherpreise +22 %, Stundenlohn +19 % seit 2020; Stundenlohn 2021–2024 linear) als Kopfgrafik des Artikels und Video. Bilder-Reels aus den fünf Folien (4:5 und 9:16, ffmpeg); `balkenbild.mjs --reel` rendert dafür Folien ohne „wischen“.
- **Bild-Renderer:** gepaarte Balken (`paare`), feste Nachkommastellen (`dezimalen`), Band kann nicht mehr gestaucht werden (vorher rutschte es bei langen Folien teils aus dem Bild).

### Nachfolge in der Tierarztpraxis (13.10.2026)

- **Neuer Datensatz `praxis-alter`:** Altersgruppen der praktizierenden Tierärzt:innen 2016–2025 als Anteile (unter 40, 40–59, ab 60), aus den Tabellen „Altersstruktur nach Tätigkeit“ der Kammerberichte. Mit Positionsangaben aus den PDF gelesen, jede Spalte gegen die Summenzeile geprüft; 2016–2018 ohne Bayern, 2019 ohne Westfalen-Lippe, 2020 linear, 2018 eine Zelle aus der Summe ergänzt (Rohdaten `ds20-alter-praktiker.json`).
- **Kopfvideo `praxis-alter-wachstum`:** Die Anteile (14 → 22 % ab 60) wirkten auf einer Achse bis 60 % flach. Jetzt die Veränderung seit 2016, hochgerechnet auf alle Praktiker:innen: ab 60 +81 %, unter 40 +21 %, 40–59 −2 %. Die Anteilsgrafik steht weiter im Artikel.
- **Zahlenformat:** Präfix „+“ setzte vor negative Werte „+-2 %“; jetzt nur das Minus (Test ergänzt). Bestehende Grafiken haben keine negativen Werte und bleiben gleich.
- **Artikel** `/beitrag/nachfolge-tierarztpraxis` mit Video, Tabelle, Atlas 2026 als Zweitquelle (49 % der Niedergelassenen über 55 aus fünf Kammern; 3.000–5.000 Praxen mit Nachfolgebedarf), Rechnung zur Nachfolgelücke. Querverweise aus den Artikeln 4, 5 und Überstunden, Abschnitt in der Datenherkunft. Post-Text `docs/linkedin/post-nachfolge.md`.

### Artikel „Überstunden in der Tierarztpraxis“ mit Bildserie (09.10.2026)

- **Neuer Artikel** `/beitrag/ueberstunden-tierarztpraxis` (Sonderauswertung) mit allen fünf Bildern, Werten im Text, Vergleichstabelle der drei Befragungen, häufigen Fragen und verlinkten Quellen mit Abrufdatum. Der LinkedIn-Post ist die Vorschau, der erste Kommentar verlinkt den Artikel. Querverweise aus den Artikeln 4, 5 und 28, Abschnitt in der Datenherkunft.
- **Karussell als Reihe erkennbar:** Jede Folie zeigt oben eine Leiste mit fünf Abschnitten und „Bild n von 5“, Bild 1 dazu „wischen →“. Für den Artikel rendert `balkenbild.mjs --web` die Bilder ohne Leiste als PNG und WebP; Folien können für das Web eigene Texte haben (`web`).

### Marke in jedem Bild und Video (09.10.2026)

- **Bildposts:** `scripts/balkenbild.mjs` setzt jeden Inhalt in einen genormten Rahmen: Band unten mit Logo, „Tiermedizin in Zahlen“ und `tiermedizin-in-zahlen.org`, Quelle und „Grafik: Thomas Freimoser“ darüber. Erstes Bild: Überstunden (`docs/linkedin/grafik-ueberstunden.png`).
- **Videos:** Standard-Wasserzeichen im Studio jetzt `tiermedizin-in-zahlen.org` statt des Namens. Die Vorschau zeichnet es ohne Tabellenziffern wie der Export; vorher standen die Bindestriche breit und der Text war länger als vom Layout berechnet.
- Regel in `CLAUDE.md` (Abschnitt Posts).
- **Karussells:** `balkenbild.mjs` kann mehrere Folien (`folien`), gestapelte Balken und Textfolien und erzeugt dazu ein PDF für LinkedIn-Dokumente. Folien ohne Quelle bricht es ab. Erstes Karussell: Überstunden in 5 Bildern (`docs/linkedin/karussell-ueberstunden.*`).

### Korrektur Teilzeit, Post „Überstunden“ (09.10.2026)

- **Korrektur:** „Jede zweite Frau in Teilzeit, aber nur 13 Prozent der Männer“ stand als Angabe zur Tiermedizin in den Artikeln 4, 5, 28 und 29, in der Dateninfo von `inhaber-angestellte` und im Post-Text 5. Laut Tierärzte Atlas beschreibt sie die Gesamtbevölkerung. Ersetzt durch Branchendaten: 54,6 Prozent Teilzeit unter angestellten Tierärzt:innen (Jensen et al., Veterinary Sciences 2026, BaT-Befragung Ende 2025), 34–43 Prozent laut Stichproben im Tierärzte Atlas; Wochenstunden aus dem GOT-Gutachten (Inhaber 50,4, Angestellte 35,1). Korrekturvermerk mit Datum in jedem Artikel.
- **Neuer Post-Text** `docs/linkedin/post-ueberstunden.md`: Überstunden und Verwaltung in der Tierarztpraxis aus drei Befragungen (GOT-Gutachten 2020, BaT 2025, FU Berlin 2016), mit Block „Gerechnet / Quellen“ und gegenläufigem Beleg.

### Startseite zeigt den Post des Tages, Tierarztmangel seit 2000 (08.10.2026)

- **Startseite:** Oben stand am Tag von Post 5 noch die Sonderauswertung von gestern (Tierarztkosten mit Praxisumsatz), weil ein Post ohne `publishedOn` nach seinem Entwurfsdatum sortiert wurde. Jetzt steht der Post auf `naechster` oben, ohne Datum bis zur Veröffentlichung.
- **Post 5 rechnet jetzt ab 2000:** Video, Artikel (Kurzfassung, Tabelle ab 2000, Abschnitt „Warum die Jahre vor 2012 gerechnet sind“, FAQ, Beschreibung), Post-Text mit Block „Gerechnet / Quellen“, Redaktionsplan, Datenherkunft und Vorschaubild auf `tierarztmangel-2000` umgestellt. `og-bilder.mjs` rendert mit Slug-Argument nur einzelne Artikel.
- **Neuer Datensatz `tierarztmangel-2000`**: Hunde und Katzen je Praxisinhaber:in und je Tierärzt:in in der Praxis, 2000–2025. Vor 2012 die Verbandsschätzung, mit dem Faktor 1,45 an die Erhebung ab 2012 verkettet; ab 2012 gleich wie `tierarztmangel`. Je Inhaber 2000–2012 gleichbleibend um 1.650–1.730, danach Anstieg auf 2.291; je Tierärzt:in in der Praxis 1.244 (2000) auf 1.101 (2025). Glätteprüfung 0 Sprünge, Lückentest grün.

### Eingebettete Grafik lädt nur noch ihren Datensatz (08.10.2026, Branch `grafik-buendel`)

- **Vorher** lud jede Grafik in Artikeln und auf der Startseite alle 21 Datensätze, die Welt- und Deutschlandkarte und racing-bars, bevor sie das erste Bild zeigte: 300 KB (gzip). **Jetzt** 127 KB plus 2–10 KB für den einen Datensatz. Kartendaten und racing-bars kommen nur noch, wenn die Grafik eine Karte oder ein Balkenrennen ist.
- **Datensätze als Dateien:** Der Build legt je freigegebenem Datensatz `grafik-daten/<id>.json` an (15 Dateien). Gesperrte Datensätze bekommen keine Datei, dieselbe Regel wie für die CSV-Downloads. Die Regel steht jetzt einmal in `src/content/freigabe-regel.ts`, Seite, Build und Livegang-Prüfung lesen sie dort.
- **Code:** Summenspalten in eigener Datei `summen.ts` (das Line Race zog darüber die Kartendaten mit), Karte per `import()` nachgeladen, Freigabe-Regel ohne Datensätze in `freigabe-basis.ts`. Studio, Diagramm-Code und Videoexport unverändert.
- **Neue Prüfungen:** `check:launch` meldet einen Blocker, wenn eine eingebettete Grafik keine Datei hat oder eine Datei für einen gesperrten Datensatz im Build liegt (Gegentest mit beiden Fehlern). `npm run check:grafiken` öffnet jede eingebettete Grafik in Chrome und prüft, dass sie zeichnet: 16 von 16, Gegenprobe greift. Glätteprüfung über 16 Datensätze: 0 Sprünge.
- Post 5 (Tierarztmangel) im Redaktionsplan auf „nächster“.

### SEO-Prüfung und Korrekturen (08.10.2026, Branch `seo-fixes-2026-10-08`)

- **Autorenseite `/ueber-das-projekt.html`:** wer schreibt, Methode, Korrekturweg, Erklärvideo (720p, 2 MB, mit Textbeschreibung), AboutPage-, Person- und VideoObject-Schema. Autor in allen Artikeln verlinkt; Person-Schema überall mit eigener URL und LinkedIn-Profil (`sameAs`). Link im Fuß jeder Seite.
- **Startseite und Archiv entdoppelt** (72 % → 24 % gleicher Text): Startseite zeigt das Neueste, fünf Titel und die Themen; `/beitrag/` ist das Archiv nach Thema mit Einleitung je Thema und Ankern.
- **Kannibalisierung aufgelöst:** Suchbegriffe von Post 2, 6, 8 und 28 getrennt; die Ketten-Übersicht heißt „Tierarztketten in Deutschland: Liste aller Gruppen“.
- **Belege:** Ketten-Übersicht mit verlinkten Quellen je Gruppe, abgerufen am 08.10.2026 (Abweichung bei Veternicum offen benannt). Datenherkunft: veralteter Einstieg und der Grundsatz „Lücke statt Schätzung“ auf die Regel „Lückenlose Reihen“ umgestellt, Abschnitte für `tierarztmangel` und `oktoberfest-preis` ergänzt. Frauenanteil in Artikel 4 an die korrigierte Kammerstatistik angeglichen (72,0 % statt 71,7 % aus der Pressemitteilung, beides genannt).
- **Studio:** fester Beschreibungstext unter der App, WebApplication-Schema.
- **Technik:** Beschreibungen höchstens 155 Zeichen (Prüfungen `check:launch` und `check:content` angepasst, vier Texte gekürzt); lastmod für alle 24 Sitemap-Adressen über `<meta name="dcterms.modified">`; Kontrast der Metazeilen (Barrierefreiheit); Anleitungsbilder als WebP (halb so groß); Einwilligungsbanner auf dem Telefon kompakter; `llms.txt` mit Autorenseite.
- **Offen:** Blockierzeit der Startseite (Grafik lädt alle Datensätze in einem Bündel); erledigt im Eintrag darüber.

### Tierarzt gegen Inflation bis 2026 (07.10.2026)

- Kopfgrafik `tierarzt-inflation` reicht jetzt bis 2026: deutscher Index und Inflation amtlich (2026 vorläufig), Niederlande 2025/2026 aus der neuen Eurostat-Tabelle `prc_hicp_minr` (ECOICOP 2, Position CP0945; Jahresmittel 2025 deckungsgleich mit der alten Reihe), Praxisumsatz 2025/2026 mit dem Wachstum von 2024 geschätzt. Artikel, Post, Datenherkunft angepasst; 2026: DE +54 %, NL +84 %, Umsatz +152 % (geschätzt), Inflation +42 %.

### Post 5 vorbereitet, Testwoche ein Post pro Tag (07.10.2026)

- **Neuer Datensatz `tierarztmangel`** für Post 5: Hunde und Katzen je Praxisinhaber:in und je Tierärzt:in in der Praxis, 2012–2025 (zwei Linien, eine Aussage). Der Redaktionsplan hatte das schon als bessere Grafik vorgesehen. Post-Text `docs/linkedin/post-05-tierarztmangel.md` mit Block „Gerechnet / Quellen“.
- **`tieraerzteschaft-deutschland` lückenlos:** Tätige 1992, 1993, 2001 und Hunde/Katzen 1992 linear; „Außerhalb von Praxen“ dort als Differenz. Übrige Werte unverändert.

### Regel „Lückenlose Reihen“ und Heimtier-Fassungen nachgebessert (07.10.2026)

- **Neue verbindliche Regel** (Projekt-`CLAUDE.md`, `docs/DATENSTANDARD.md` Abschnitt 7, `docs/REDAKTION.md`): keine leeren Jahre; fehlende Werte recherchieren, sonst mit naheliegenden Daten rechnen (linear, verketten, über verwandte Reihe fortschreiben, nächsten Beleg halten) und in Dateninfo, Datenherkunft und Post benennen. Neuer Test `src/test/luecken.test.ts` für alle Datensätze ab 07.10.2026; schlug vor der Korrektur bei `heimtiere-alle` an (53 leere Zellen, Jahr 1992 fehlte).
- **`heimtiere-alle`** heißt jetzt „Heimtiere und Pferde in Deutschland“ (Pferde sind keine Heimtiere) und ist 1991–2025 lückenlos: Pferde aus der Viehzählung aller Halter 1990–1996 und FN 2015/2019/2025, dazwischen linear; Gartenteiche und Terrarien vor 2002 mit dem Wert von 2002.
- **`heimtiere-dach`** reicht jetzt von 1991 bis 2025: AT/CH 2010–2015 aus FEDIAF und VHN (über 2016 verkettet), vor 2010 mit dem Anteil an Deutschland wie 2010.
- Post „Tierarzt gegen Inflation“ mit Block „Gerechnet / Quellen“.

### Heimtiere: zwei neue Fassungen (07.10.2026)

- **`heimtiere-alle`:** Heimtiere in Deutschland mit Gartenteichen (ab 2002) und Pferden (FN: 1,25 Mio. 2019, 1,3 Mio. 2025). Eine Zierfisch-Reihe gibt es nicht (nur 1999/2000, rund 85 Mio.).
- **`heimtiere-dach`:** Deutschland, Österreich und Schweiz zusammen, 2016–2025, Katzen, Hunde, Kleintiere, Ziervögel. Nationale Primärquellen (ÖHTV, VHN, AMICUS) statt FEDIAF.
- **Line Race:** Reihen, die gleichauf enden, tauschten im letzten Bild die Beschriftung, weil bei Gleichstand das Alphabet entschied, kurz davor aber eine Rundungsdifferenz. Jetzt bleibt oben, wer zuletzt höher lag. Glätteprüfung über alle 15 Datensätze: 0 Sprünge; die Endbilder der alten Grafiken bleiben gleich.

### Google Analytics 4 mit Einwilligung auf allen Seiten (07.10.2026)

- **Messkennung `G-B7KKZGD0J2`** als Repository-Variable `VITE_GA_ID`. Ohne Variable bleibt alles aus wie bisher.
- **Einwilligung jetzt auch auf den statischen Seiten** (Startseite, Artikel, Datenherkunft, Rechtstexte, 404): Bisher gab es das Banner nur im Studio, die Artikel hätten also nie gemessen. Gemeinsame Bausteine in `src/lib/consent.ts`, ein Speicherschlüssel für die ganze Seite. Das Google-Skript lädt erst nach „Einverstanden“; „Nein danke“ ist gleich groß. Widerruf über „Cookie-Auswahl“ im Fuß jeder Seite und in der Datenschutzerklärung.
- **Fehler behoben, der nie aufgefallen war:** Der Lader im Studio schob ein Array in den dataLayer; gtag.js erwartet das `arguments`-Objekt und hätte die Einträge verworfen.
- **Livegang-Prüfung:** erkennt GA jetzt auch, wenn es aus dem JavaScript-Bündel nachgeladen wird (einkompilierte Messkennung), und meldet weiter einen Blocker, wenn Datenschutzerklärung und Einbindung auseinanderlaufen (Gegentest durchgeführt).

### Sonderauswertung Tierarztkosten gegen Inflation (07.10.2026)

- **Neuer Datensatz** `tierarzt-inflation`: Anstieg seit 2000 für die allgemeine Untersuchung von Katze (+230 %), Hund (+120 %) und Pferd (+101 %) laut GOT, Tierarztleistungen laut Verbraucherpreisindex (+85 %), Inflation (+66 %) und Maß (+147 %). Die Destatis-Reihe stammt aus der öffentlichen GENESIS-Tabellenansicht, die GOT-Beträge aus den Bundesgesetzblättern 1999, 2008, 2017 und der GOT 2022.
- **Artikel** „Tierarztkosten seit 2000 im Vergleich zur Inflation“ als neue Art `auswertung` (ohne Post, auf der Startseite als „Neu“), Eintrag in der Datenherkunft, Vorschaubild.
- Datensatz-Vorschläge können ein Präfix setzen (`prefix: '+'`).
- **Nachgeprüft und umgebaut (gleicher Tag):** Die Monatswerte des Index springen genau zu den GOT- und Steuerterminen (Dezember 2022 +37,5 %); er bildet also Gebührensätze ab. Statt einer einzelnen Untersuchung zeigen Katze, Hund und Pferd jetzt einen eigenen Warenkorb „Routinejahr“ (Impftermin + Krankheitsbesuch, einfacher Satz mit MwSt., Jahresdurchschnitt nach Geltungstagen): Katze +220 %, Hund +143 %, Pferd +123 %. Alle GOT-Positionen aus den vollständigen Gebührenverzeichnissen 1999, 2008, 2017 und 2022 gelesen. Die Maß ist 2020/21 linear gerechnet. Artikel mit Index-Treppe, Warenkorb, Kastrationen und Rechenbeispiel zum Abrechnungsfaktor.
- **Zweiter Umbau nach Kritik „sieht angreifbar aus“ (gleicher Tag):** Die Grafik überlagert jetzt drei unabhängige amtliche Quellen, 2010–2024: deutscher Tierarzt-Preisindex (+54 %, Stufen), Tierarzt-Preisindex der Niederlande ohne Gebührenordnung (+65 %, gleichmäßig, Eurostat) und Umsatz der Tierarztpraxen (+122 %, Umsatzsteuerstatistik), dazu Inflation (+35 %) und Maß (+70 %). Hund/Katze/Pferd nur noch als Lupe im Artikel, mit dem Abrechnungsfaktor 1,44 aus der GOT-Studie 2019 als Szenario. Neue Rohdaten `ds17-tierarzt-umsatz.json`.
- **Line Race, erstes Bild:** Stehen alle Reihen auf demselben Wert (Anstieg 0 %), lagen Labels übereinander, weil im Mittelungsfenster einmal der Name und einmal der Wert die Reihenfolge bestimmte. Das Fenster beginnt jetzt knapp über 0. Glätteprüfung über alle zwölf Datensätze: 0 Sprünge.
- **Dritte Fassung (gleicher Tag):** Katze, Hund und Pferd (GOT-Routinejahr, gleicher Faktor) wieder als Linien in der Grafik, die Maß raus. Sieben Reihen, Farben mit dem Palettenvalidator geprüft. Artikel führt mit der Kernaussage: teurer als die Inflation, am stärksten die Routine, und die GOT 2022 hat nachgeholt und umverteilt.
- **Vierte Fassung: eine Grafik, eine Aussage.** Die Sieben-Linien-Grafik war unlesbar, weil Katze, Hund, Pferd und der Preisindex bis 2021 deckungsgleich liefen. Jetzt zwei Grafiken: `tierarzt-inflation` oben („Deutschland steigt in Stufen“: Preise DE und NL, Praxisumsatz, Inflation) und neu `tierarzt-routinejahr` im Text (Routinejahr in Euro je Tierart, 2010–2026). Bestehende Datensätze und das Diagramm-Modul unverändert.
- **Inhaltsprüfung:** `check:content` las Kachel-Texte und Datenkunde nur in doppelten Anführungszeichen; Datensätze in einfachen meldete sie fälschlich mit 0 Zeichen. Jetzt beide Schreibweisen.

### Neues Format „Säulen + Linie“, Exkurs Oktoberfest (04.10.2026)

- **Auf LinkedIn gepostet** am 04.10.2026: Der Artikel zeigt „auf LinkedIn seit“. Neu: `linkedin_datum` und `linkedin` im Kopf von Beiträgen ohne Post. Kommentarbild der reduzierten Fassung in `docs/linkedin/`.
- **Zweite Grafik im Artikel:** reduzierte Fassung `oktoberfest-preis` ohne Bier (Besucher als Säulen, Maßpreis und Inflation als Linien). Neu im Artikel-Generator: `::grafik <Datensatz> [Diagrammart]` als eigene Zeile bettet eine weitere Grafik mitten im Text ein, samt CSV.
- **Nachtrag am Abend:** Wiesn 2026 vorläufig ergänzt (Bilanz der Stadt: 7,4 Mio. Besucher, Rekord; Bier und Maßpreis aus den gemeldeten Steigerungen fortgeschrieben, Inflation aus den Monatsraten). Besucher stehen jetzt als zweite Säule neben dem Bier statt als Zahl oben links. Artikel um „Mehr Gäste, weniger Bier pro Kopf“ erweitert (0,93 Liter je Besucher, niedrigster Wert seit 2001).

- **Neue Diagrammart Säulen + Linie** (`combo`): Reihen der linken Achse als Säulen, Reihen mit Y2 als Linien. Umgesetzt als Modus des Linienrenderers, damit feste Achsen, mitlaufende Summen, Glätte und der Bild-für-Bild-Export gleich bleiben. Jede Säule wächst hoch, bis die Linien ihr Jahr erreichen. Im Studio unter Format & Diagrammtyp, in der Grafik der Artikel und im Export.
- **Veränderung seit Beginn in Prozent** hinter jedem Wert (Line Race und Säulen + Linie), etwa „15,33 € (+379 %)“. Ohne Veränderung steht nichts dahinter.
- **Lücken mitten in einer Reihe** (zwei Jahre ohne Wiesn): Die Linie bleibt stehen statt zu verschwinden, Beschriftungen blenden vor der Lücke aus und danach wieder ein. `check:glaette` prüft das, 0 Sprünge.
- Achsenbeschriftung ohne Nachkommastellen, wenn alle Achsenwerte ganze Zahlen sind („15 €“ statt „15,00 €“).
- **Neuer Datensatz** `oktoberfest` (Statistisches Amt München, 1985–2025, plus Verbraucherpreisindex von Destatis), Rubrik „Exkurs“, freigegeben über `datensaetzeOhnePost`.
- **Artikel** „Oktoberfest in Zahlen: Maßpreis, Bier und Inflation“ als neue Art `exkurs` (ohne Post, auf der Startseite als „Neu“), Datenformat-Seite „Säulen + Linie“, Eintrag in der Datenherkunft, Vorschaubild, LinkedIn-Text in `docs/linkedin/post-exkurs-oktoberfest.md`.

### Mobil zuerst: Startseite, Grafik in jedem Artikel, Studio unter /studio/ (03.10.2026)

- **Startseite ist das Magazin:** `/` zeigt den neuesten Artikel mit laufender Grafik, alle Artikel und das Studio als Angebot zum Selbermachen. Erzeugt von `scripts/build-artikel.mjs`, statisch und ohne JavaScript lesbar.
- **Studio unter `/studio/`**, Redaktionsplan unter `/studio/#redaktionsplan`. Alte Links (`/?beispiel=…`, `/#redaktionsplan`) leitet die Startseite weiter. In der Kopfzeile steht das Studio als letzter Punkt, umrandet statt gefüllt.
- **Animierte Grafik in jedem Artikel**, direkt unter dem ersten Absatz, mit „Im Studio öffnen“ und CSV. Sie läuft in einem schlanken iframe (`grafik.html`, `src/grafik/`), lädt erst in der Nähe des Bildschirms, startet, sobald sie zur Hälfte sichtbar ist, und hält an, wenn sie hinausscrollt. Hochkant 4:5 auf dem Telefon, 16:9 am Rechner, mit eigenen Rechenformaten, damit die Beschriftung auf 360 Pixel bei gut 10 Pixeln liegt statt bei 7. Auch auf den Seiten zu Bar Race, Line Race, Karte und im Artikel über die Tierarztketten. Steuerbar über `grafik:` im Kopf eines Entwurfs.
- **Studio auf dem Telefon:** Die Seite scrollt als Ganzes statt in eingeklemmten Bereichen, die Bühne hat das Seitenverhältnis des Videos, die Reiter Daten, Gestaltung, Export bleiben oben stehen. Der Leerzustand ragte aus der Bühne, jetzt steht er im normalen Fluss. Kopfzeile wie auf den Artikelseiten, ohne waagrechtes Scrollen.
- **Artikelseiten auf dem Telefon:** Navigation passt in eine Zeile, Tippziele mindestens 36 Pixel, ruhigere Listen, Grafik bis an den Rand.
- **Neue Prüfung `npm run check:mobil`** (`scripts/pruefe-mobil.mjs`): lädt jede Seite auf 360 Pixeln mit Touch und meldet waagrechtes Scrollen, überstehende Elemente, zu kleine Schrift und Tippziele. Läuft auch mit `--breite 320`/`768` und `--fotos`.
- **Behoben:** Layout wurde manchmal mit den Maßen der Ersatzschrift berechnet, weil das Ereignis „loadingdone“ nach dem Promise von `document.fonts.load` kommt; ein Titel konnte dann unter die Jahreszahl laufen. Der Messspeicher wird jetzt nach dem Laden der Schrift ausdrücklich geleert.
- **Kürzere Reihennamen** im Datensatz „Tierarztpraxen im Wandel“ (Praxisinhaber:innen, Angestellte in Praxen, Außerhalb von Praxen, Tätige gesamt, Hunde und Katzen), weil die langen Namen der Statistik in 4:5 und in der Grafik gekürzt wurden. Achsenzahlen im Bar Race werden in schmalen Formaten früher ausgedünnt.
- Technik: Die Bühne ist als `Buehne` aus dem Studio gelöst (Daten, Einstellungen und Abspielsteuerung als Props), `beispielLaden()` macht aus einem Datensatz Tabelle und Einstellungen für Studio und Grafik gleichermaßen.

### Post 28: Die Tiermedizin wird weiblich (02.10.2026)

- **Neuer Datensatz** `geschlecht-praxis`: Praxisinhaberinnen, Praxisinhaber und angestellte Tierärztinnen und Tierärzte 2002–2025, dazu der Frauenanteil aller Tätigen als mitlaufende Zahl. Alle 24 Jahrgänge aus Tab. 1 der BTK-Statistik gelesen (`data/raw/ds14-geschlecht.json`), nichts interpoliert; ersetzt eine zugelieferte Vorlage mit 19 von 26 interpolierten Jahren. `check:glaette`: 1.380 Bilder, 0 Sprünge.
- **Artikel 28** fertig und online: Zeitreihe statt Näherung, 72,0 statt 71,7 Prozent (Tab. 1 der korrigierten Fassung, Pressemitteilung im Text erklärt). Befund: Der Rückgang der Praxisinhaber seit 2019 ist ein Rückgang der Männer (minus 1.038, Frauen plus 235).
- Datenherkunft um „Die Tiermedizin wird weiblich“ und das bisher fehlende „Wem die Tierarztketten gehören“ ergänzt.
- **Lücke geschlossen:** Angestellte Tierärzt:innen 2002 (3.784) aus Tab. 1 der BTK-Statistik 2002 in Datensatz 1 nachgetragen; damit ist auch „Tätig außerhalb von Praxen“ 2002 berechnet. Texte in Dateninfo, Datenherkunft, DATASETS.md und Artikel 4 angepasst.
- **Behoben:** Die Eigentümer-Ableitung stand von Hand in der erzeugten Datei `src/samples/data.ts` und wäre beim nächsten `build-samples` verloren gegangen. Sie steht jetzt im Generator.

### Gestaltung: ein Auftritt für Magazin und Studio (02.10.2026)

- Kopfzeile aller statischen Seiten: dasselbe Zeichen wie im Studio, „Studio“ als Knopf, der aktuelle Bereich markiert, auf dem Handy eine einzeilige, wischbare Navigation statt Umbruch.
- Artikelübersicht: beschreibende Überschrift statt des Markennamens, Artikelliste als ruhige Zeilen mit Trennlinien statt Aufzählung mit unterstrichenen Links.
- Studio-Kopf: Links zu Artikeln und Datenformat, Ansichtsumschalter ohne Zeilenumbruch, Design-Auswahl ohne losen Begleittext.
- Leere Bühne: statt eines verwaisten Titels aus dem letzten Datensatz ein Startzustand mit Weg zum Datenformat und zur Vorlage. Im Datenpanel ein sichtbarer Hinweis „So muss die Tabelle aussehen“.

### Bereich „Datenformat“ (02.10.2026)

- **Neuer Menüpunkt Datenformat** (`/datenformat/`): Hauptseite „Tabellen für animierte Diagramme vorbereiten“ und Unterseiten für Bar Race, Line Race, Karte und Einstellungen. Quellen in `src/content/datenformat/*.md`, gebaut von `scripts/build-artikel.mjs` mit TechArticle-, Breadcrumb- und FAQ-Auszeichnung; in Sitemap, llms.txt, Kopf- und Fußzeile, Studio-Kopf und Datenpanel verlinkt.
- **Für KI-Assistenten:** jede Seite auch als Markdown (`/datenformat/<seite>.md`), alle zusammen in `/datenformat/datenformat.md` mit absoluten Links, dazu ein Prompt zum Kopieren.
- **Datenschutz-Abschnitt** auf der Hauptseite: Tabellen werden nur im Browser gelesen, liegen nur im Arbeitsspeicher des Tabs und kommen nie beim Betreiber an. Gespeichert werden lokal nur Einstellungen.
- **Datenschutzerklärung korrigiert:** Sie sagte „keine Nachladung von fremden Servern“, aber ohne WebCodecs lädt der Export ffmpeg.wasm von jsDelivr. Jetzt offengelegt, mit Verantwortlichem laut jsDelivr; dazu, welche eingegebenen Texte im lokalen Speicher landen.
- **Ländernamen:** Frankreich (FR), Großbritannien (GB), Serbien (RS), Benin (BJ) und Burkina Faso (BF) waren unter veralteten CLDR-Codes (FX, YU, DY, HV) eingetragen, eine Spalte „FR“ blieb grau. `build-laendernamen.mjs` lässt veraltete Codes jetzt aus, Test in `geo.test.ts`.
- Generator: Codeblöcke in Markdown, ohne sichtbare Einrückung in `<pre>`.

### Lokal alles, live nur Gepostetes (29.09.2026)

- **Freigabe an:** Live bietet das Studio nur Datensätze aus veröffentlichten Posts und dem aktuellen Post an (6 statt 12). Der Redaktionsplan zeigt live die veröffentlichten Posts, den aktuellen und drei Vorschauen ohne Zahlen und Datensatz (`vorschauPosts: 4`), dazu „Weitere N Posts folgen“.
- **Lokal bleibt alles sichtbar** für die Videos. Unten links schaltet der Entwicklungsserver auf die Live-Ansicht um (`?live`); jeder Post nennt lokal, wie er live erscheint.
- Verweise „baut auf Post N“ nur noch auf Posts, die live auch stehen.
- Post 5 heißt „Tierarztmangel? Kommt darauf an, wen man zählt“: Die Kammer zählt Inhaber, nicht Praxen.
- Test für das Vorschaufenster, auch für vorgezogene Posts (`src/test/freigabe.test.ts`).
- Entwurf LinkedIn-Artikel „Vibecoding, Datenforschung und mehr“ (`docs/linkedin/`), Einschub nach Post 7.
- Post 7 („2015 gab es diesen Markt noch nicht“) vorgezogen, Post 5 zurückgestellt; sein Artikel bleibt über `vorabOnline` online, und Datensätze von `vorabOnline`-Posts sind live freigegeben, damit „Datensatz im Studio öffnen“ funktioniert. Zwei Kontextlinks auf den Post-7-Artikel.
- **Neuer Datensatz „Wem die Tierarztketten gehören“** (`ketten-eigentuemer`) für Post 8: die Ketten-Standorte in fünf Blöcken nach heutigem Eigentümer, im Code aus `KETTEN` abgeleitet. Post 6 hatte das Ketten-Video schon verwendet. Artikel 8 mit Zeitreihe der Blöcke, `check:glaette` prüft den Datensatz mit (660 Bilder, 0 Sprünge).
- Post 8 („Nicht jede Gruppe gehört einem Fonds“) statt Post 7: Post 6 hatte die Entwicklung seit 2015 auf LinkedIn schon erzählt. Der Post-7-Artikel bleibt über `vorabOnline` online.

### SEO/GEO-Pflegerunde 1 (27.09.2026)

- Artikelentwürfe 17 (VDH-Gesamtzahlen jetzt belegt in DATASETS.md), 24 (Aufteilung Nutztiere/Pferde ab 2019: 718 reine Nutztier-, 989 reine Pferdepraxen 2025) und 30 (Adresse, Quellcode) sind fertig; 27 von 31 bereit.
- 14 Entwurfstitel über 60 Zeichen gekürzt; `check:content` meldet Titel über 60 jetzt als Mangel statt ab 70 als Hinweis.
- Datendoku-Korrekturen und die Rinder-Deutschlandzeile aus den Hintergrundaufgaben übernommen.

- **Widerspruch behoben:** Der Ketten-Artikel nannte 106 Standorte für Tierarzt Plus und 483 in Summe, Post 6 und Video 111 und 505. Stand der Hintergrundaufgabe übernommen (ds12).
- **Tote Quelle:** IVH-Link lieferte 404, auf die aktuelle Seite umgestellt; sie bestätigt 33,4 Mio. Heimtiere und 15,7 Mio. Katzen 2025.
- **Veraltete Zahl:** „zehn Datensätze“ in Datenherkunft und llms.txt, es sind zwölf – jetzt ohne feste Zahl.
- Titel auf höchstens 60 und Beschreibungen auf 50–160 Zeichen; `check:launch` prüft beides jetzt als Blocker (Gegenprobe mit 81-Zeichen-Titel schlägt an).
- Interne Verlinkung: vier Seiten hatten weniger als drei eingehende Links; neue Kontextlinks und „Alle Artikel“ in jedem Artikel. Neue Prüfung `npm run check:links` (auch in der Pipeline) – das Build-Audit des Pflege-Skills zählt relative Links nicht.
- WebSite-Auszeichnung auf der Startseite (Herausgeber: Person), Atom-Feed `/feed.xml`.
- Pipeline: `index.html` überschrieb beim Deploy die eigene 404-Seite – entfernt.

### Behoben (Line Race: flüssige Animation)

- **Keine Knicke:** Zwischen den Jahren monoton kubisch interpoliert (Steffen, wie d3.curveMonotoneX) – die Linie läuft glatt durch jeden echten Wert, ohne zu überschießen; Punkt, Wert und Linie folgen derselben Kurve.
- **Keine Geisterlinien:** Reihen außerhalb der Top N blenden stetig aus, statt blass stehen zu bleiben; beendete Reihen blenden innerhalb einer Periode aus.
- **Keine Sprünge:** Beschriftungen tauschen beim Kreuzen zweier Linien gleitend die Plätze (zeitlich gemittelter Versatz, rein aus den Daten, also exportfest); neue Reihen wachsen weich in die Rangfolge; Namen blenden erst bei klarer Sichtbarkeit ein. Das Schlussbild ist exakt kollisionsfrei.
- Summe: Zahl und Einheit in einer Zeile, „515Standorte“ klebte zusammen.
- **`npm run check:glaette`** (`scripts/pruefe-glaette.mjs`): fährt jeden Datensatz mit 60 Bildern je Jahr ab und meldet jeden Sprung in Position oder Deckkraft. Stand: 7 Datensätze, 10.740 Bilder, 0 Sprünge.

### Behoben (Ketten-Chart)

- Ketten-Datensatz: Der Marker „existierte noch nicht“ stand als 0 in der Tabelle – gegen den eigenen Datenstandard. Führende Nullen sind jetzt leer; 2015 erscheinen nur die fünf Gruppen, die es gab, statt fünfzehn mit „0“.
- Line Race: Top N nach Rang statt nach Wert – bei Gleichstand an der Grenze wurden alle Reihen mit dem Grenzwert hervorgehoben.
- Nach einem Deploy lädt ein offener Tab einmal neu, wenn ein nachgeladener Programmteil fehlt. Vorher startete dann etwa das Bar Race einfach nicht.

### Neu

- **Summenspalten im Line Race** als große mitlaufende Zahl oben links statt als Linie, im Bar Race ausgeblendet. Der Ketten-Datensatz nutzt das: „Summe: Alle Gruppen (Standorte)“ statt „TOTAL Deutschland“, die Achse reicht damit bis 120 statt 600. Feste Farben je Reihe über `suggested.colors`, Restgruppe grau, Top 6.

- **Weltkarte Hund oder Katze ist Post 3** mit eigenem Artikel „Mehr Katzen oder Hunde?“ (Welt und Deutschland). Die Posts 3–15 sind zu 4–16 aufgerückt, der alte Post 16 ist im neuen Post 3 aufgegangen. Der bereits veröffentlichte Tierärzte-Artikel bleibt über `vorabOnline` online.

- **Kopf- und Fußzeile aus einer Quelle** für alle statischen Seiten (Artikel, Übersicht, Rechtstexte, 404): Die Kopfzeile bleibt beim Scrollen stehen und enthält nur Navigation, Impressum und Datenschutz stehen im Fuß. Die Seiten tragen Platzhalter, die Vite beim Build mit tiefenrichtigen Pfaden füllt.

- **Datenstandard 1.0** (`docs/DATENSTANDARD.md`) mit Vorlagen als Excel und CSV (`public/vorlagen/`, `scripts/build-vorlagen.mjs`) und der öffentlichen **Anleitung „Weltkarte nach Daten einfärben und animieren“** mit fünf Screenshots, die `scripts/screenshots-anleitung.mjs` aus dem echten Studio erzeugt (Chrome-Fernsteuerung ohne Abhängigkeit, `scripts/lib/cdp.mjs`).
- **Summenspalten auf der Karte:** Spalten `Summe: Name (Einheit)` erscheinen als Mini-Linie mit aktuellem Wert im Seitenpanel. Weltkarte Hund/Katze zeigt damit die weltweite Zahl der Hunde und Katzen (`scripts/build-welt-summen.mjs`, China und Brasilien korrigiert).
- **Ländernamen deutsch, englisch oder ISO-Code** (`src/assets/laendernamen.json`, 504 Schreibweisen). Behebt die grau gebliebene DR Kongo.
- **Kartenabgleich** im Studio: zeigt erkannte Karte, Summenspalten und Spalten ohne Fläche – mit derselben Funktion, die die Karte zeichnet.
- Kipppunkt und Stufennamen der Karte in der Gestaltung einstellbar; neutral „darunter/darüber“, wenn keine Namen gesetzt sind. Mit Stufen immer fünf Zeilen, Panelbreite nach den Stufennamen.
- Artikelgenerator: Anleitungen ohne Post (`art: anleitung`), Bilder mit festen Maßen, HowTo-Auszeichnung, Inline-Code.

### Behoben

- Doppelte React-Schlüssel in der Palettenvorschau (Palette „Monochrom“ enthält Farben mehrfach).

- **Umbenannt in „Tiermedizin in Zahlen“** (vormals Chart Race Studio). Das Werkzeug heißt jetzt „Studio“. Repository und Adresse bleiben vorerst, damit bestehende LinkedIn-Links weiter funktionieren.

- `llms-full.txt` mit dem Volltext aller Live-Artikel für Antwortmaschinen; 404-Seite mit Wegweiser.
- Artikelentwürfe 4 („Tierarztmangel in Deutschland: was die Zahlen zeigen“) und 16 (Weltvergleich Katze/Hund) auf gemessene Suchanfragen ausgerichtet.
- Markenname nur noch in `src/content/legal.json` (`siteName`) – eine Umbenennung ist eine Zeile.

- **Erste Artikel online** (Posts 1–3) unter `/beitrag/`, mit Übersichtsseite „Tiermedizin in Zahlen“, CSV-Download je Datensatz und Dataset-Auszeichnung für die Google-Datensatzsuche.
- **SEO/GEO:** Zielfragen der drei Artikel auf gemessene Suchanfragen umgestellt (docs/KEYWORD-RECHERCHE.md, Abschnitt 9); erster Absatz beantwortet die Kopfanfrage, inklusive der Unterscheidung 46.089 Kammermitglieder gegen 34.476 Tätige. Vorschaubilder für LinkedIn (`scripts/og-bilder.mjs`), Standard-og:image für alle Seiten, statischer Inhalt auf der Startseite für Crawler ohne JavaScript, `lastmod` nur mit echtem Datum, Canonical für Verzeichnisseiten.
- `check:launch` meldet tote interne Links und ungültige strukturierte Daten als Blocker.

- **Visiten:** Der Redaktionsplan ist in Staffeln zu je 30 Posts gegliedert, mit Umschalter in der Oberfläche. Postnummern laufen über alle Visiten durch.
- **Freigabe** (`src/content/freigabe.json`), beide Schalter vorbereitet und aus: Beispiel-Datensätze erst nach Veröffentlichung ihres Posts zeigen, Artikel erst nach Veröffentlichung bauen.
- **Artikel je Post:** 30 Entwürfe in `src/content/artikel/`, erzeugt zu `beitrag/<slug>.html` mit Article- und FAQPage-Auszeichnung, Sitemap- und llms.txt-Eintrag. Entwürfe nie im Build; Vorschau unter `npm run dev` → `/beitrag/entwurf/`. `check:content` prüft jeden Entwurf.
- `?beispiel=<id>` öffnet einen Datensatz direkt im Studio.

- **Choroplethenkarte der Bundesländer** als dritter Diagrammtyp. Wie der Line-Renderer eine reine Funktion der Zeit (`renderAt`), damit der Frame-für-Frame-Export reproduzierbar bleibt; zwischen zwei Jahren wird interpoliert, die Farbe wandert also weich. Feste Farbdomäne über den gesamten Zeitraum, Legende und eine mitlaufende Rangliste mit den Werten des aktuellen Jahres.
- Geometrie wird vorab aus `data/geo/deu.topo.json` erzeugt (`scripts/build-geo.mjs`) und mitgeliefert – zur Laufzeit wird nichts nachgeladen und keine TopoJSON-Bibliothek gebraucht.

### Geändert

- Ketten-Artikel auf den Datensatz vom 17.09.2026 gebracht: Tierarzt Plus Partner über 110 statt 106, VetPartners 30 statt 28, VetGruppen über 30 statt 26, TeamVet 27 statt 24, Veternicum Nesto über 25 statt 23, filu 11 statt 12; Summe mindestens 501 statt 483. Wo das Ranking vom 08.07.2026 abweicht, nennt der Artikel beide Werte. Die Methodenregel folgt jetzt dem Datensatz (neuerer Beleg, bei gleichem Stand der höhere) statt der alten Quellenhierarchie. `docs/DATASETS.md` 3f auf ds12 umgeschrieben.
- Redaktionsplan korrigiert: AniCura 78 statt 69, TeamVet 27, filu 11, Anteil Kleintierpraxen 52,9 Prozent aller Inhaber, Katzen „fast verdreifacht“ statt „dreimal so stark“, Rinderbestand minus 39 statt „halbiert“, Nutztierpraxen ab dem gesamtdeutschen Wert 1991.
- Impressum und Datenschutz sind statische Seiten mit `noindex, follow` statt Hash-Routen, aus einer JSON-Quelle erzeugt und aus der Sitemap genommen.
- `check:launch` läuft gegen den Build und prüft zusätzlich Canonical, Sitemap gegen noindex in beiden Richtungen, Favicon-Größen und ob Datenschutztext und tatsächliche Einbindung zusammenpassen.
- `companyName` ist leer: „Petleo" allein wäre nach § 5 DDG unvollständig, weil die Rechtsform fehlt.

### Behoben

- Die Legende der Weltkarte lag über ihren eigenen Farbkästchen. Der Layouttest hatte das übersehen, weil er nur Text gegen Text prüfte — er vergleicht jetzt auch Text gegen gefüllte Flächen und fand damit sofort zwei weitere Fehler im Hochformat.

- **Alle Seiten trugen dasselbe Canonical** und zeigten auf die Startseite. Beide Artikel wären damit aus dem Index gefallen. Canonical wird jetzt je Seite gesetzt, Seiten mit noindex bekommen keines.

- Die Karte animierte in der Vorschau nicht. Der Renderer brachte keine eigene Abspielschleife mit; die Vorschau ruft aber nur `play()` und verlässt sich darauf, dass der Renderer selbst läuft und Datumswechsel meldet. Im Export fiel das nicht auf, weil der die Zeit selbst stellt.
- Die Exportlänge wich von der Anzeige ab: Bei Datensätzen mit Jahreslücken lieferte der Export 53,8 s, während die Oberfläche 46,0 s versprach.

## [0.1.0] – 2026-09-17

Erste Veröffentlichung.

### Enthalten

- **Studio:** Bar Chart Race (racing-bars) und Line Chart Race (eigener D3-Renderer, optional zweite Y-Achse), vier Formate (16:9, 1:1, 4:5, 9:16) mit formatabhängigem Layout und Live-Vorschau in Zielauflösung.
- **Daten:** CSV/XLSX-Upload oder editierbare Tabelle, Wide- und Long-Format-Erkennung, Datenprüfung, Lücken interpolieren oder fortschreiben.
- **Export:** deterministisch Frame für Frame über WebCodecs `VideoEncoder` (H.264) und `mp4-muxer` im Web Worker, Fallback `ffmpeg.wasm`, dazu GIF und PNG. Standbild am Anfang und Ende ist in Datei und Gesamtlänge enthalten.
- **Zehn Beispiel-Datensätze** aus der deutschen Tiermedizin mit recherchierten Zahlen, Quelle, Dateninfo und offengelegten Lücken. Jeder trägt Recherche- und Prüfdatum.
- **Redaktionsplan** mit 30 aufeinander aufbauenden Posts unter `#redaktionsplan`, verlinkt mit den Datensätzen und nach Veröffentlichung mit den LinkedIn-Beiträgen.
- **Artikel** als eigene statische Seiten mit echter URL und strukturierten Daten: „Wer betreibt die Tierarztpraxen in Deutschland?" und „Woher die Zahlen kommen".
- **Recht und Messung:** Impressum und Datenschutz aus einer Quelle, Cookie-Einwilligung nach § 25 TDDDG (Skript erst nach Klick), Google Analytics und Cloudflare Web Analytics optional, Search Console und Sitemap.
- **Prüfskripte:** `npm run check:launch` (Blocker vor dem Livegang) und `npm run check:content` (dünne, doppelte, unverlinkte Inhalte).

### Bekannte Einschränkungen

- Die Anschrift im Impressum fehlt noch; bis dahin meldet `check:launch` einen Blocker und die Seite gehört nicht in den öffentlichen Betrieb.
- Belegte und geschätzte Werte sind in den Daten markiert, im Diagramm aber noch nicht visuell unterscheidbar.
- Der Browser-Layouttest (`scripts/browser-overlap-check.js`) braucht ein sichtbares Browser-Fenster; in einem versteckten Tab ist `requestAnimationFrame` gedrosselt und das Diagramm rendert nicht nach.

# SEO- und GEO-Protokoll – Humanmedizin in Zahlen

Loop ab 26.10.2026: „Verbessere die Website. Sei kreativ und fokussiere dich auf Wins im Bereich SEO und GEO. Stelle
sicher, wir halten alle gängigen SEO-Tipps ein. Mindestens 15 Wiederholungen.“ Je Runde ein Hebel, geprüft gegen den
Build (`SITE=humanmedizin VITE_SITE_URL=https://humanmedizin-in-zahlen.org npm run build`), nicht gegen den Quelltext.

Grenzen: Kernänderungen (außerhalb `sites/`) tragen beide Seiten und stehen im CHANGELOG; der Tiermedizin-Chat arbeitet
parallel an SEO/GEO im Kern, deshalb Kernänderungen klein halten und vorher `git pull --rebase`. Kein Push ohne Freigabe.
Die Seite ist noch nicht live (Domain, Repo, Deploy-Key fehlen) – Live-Prüfungen (Search Console, Rich-Results-Test,
Trailing Slash, Header) erst danach.

## Ausgangslage (Runde 1)

| Prüfpunkt | Stand |
|---|---|
| Titel ≤ 60, Description ≤ 155 | alle indexierbaren Seiten eingehalten |
| Canonical, og:*, twitter:card | auf allen indexierbaren Seiten |
| `noindex, follow` | Impressum, Datenschutz, 404, Studio; nicht in der Sitemap |
| Strukturierte Daten | WebSite + Person/Organization (Start), Article + Dataset + FAQPage (Artikel), Article + FAQPage (Säulenseite), CollectionPage, AboutPage |
| `llms.txt`, `llms-full.txt` | vorhanden, mit „Aussagen, die ohne Kontext irreführen“ |
| robots.txt, sitemap.xml | vorhanden, Sitemap nur indexierbare Seiten |
| Eine `h1` je Seite, Bilder mit `alt` | eingehalten |

## Runden

| Runde | Datum | Hebel | Ergebnis |
|---|---|---|---|
| 1 | 26.10.2026 | Eigene Vorschaubilder (1200 × 630) je Artikel | 11 Karten mit Titel und Kernzahl in `public/beitrag/og/`; vorher zeigte jeder geteilte Link die Standardkarte. Das Bild steht auch als `image` im Article-Schema (für Artikel-Rich-Results erforderlich). |
| 2 | 26.10.2026 | Glossar `artikel/begriffe-praxis-it.html` mit `DefinedTermSet` (17 Begriffe: PVS, KBV-Prüfnummer, KVDT, LDT, KIM, eArztbrief, eAU, TI, MVZ, BAG …), je Begriff Anker, Quelle und Zahl der Seite | Für „Was ist …“-Fragen zitierfähig; verlinkt aus Fuß, Säulenseite, Datenherkunft, Über das Projekt, Post 1 und `llms.txt`; in Sitemap und Zahlenprüfung. Nebenbei: „126 Systeme“ in Post 10 auf „126 Zeilen“ korrigiert (wie Säulenseite, Varianten zählen mit). `check:mobil` maß fremden Server auf :5173 – bricht jetzt ab, wenn dort nicht unsere Seite läuft. |
| 3 | 26.10.2026 | „Häufige Fragen“ auf der Startseite (sichtbar + FAQPage), je Artikel eine Frage mit Zahl | 11 Fragen im Profil; jede erscheint erst, wenn ihr Artikel live ist (jetzt 1). Die Konsistenzprüfung verlangt, dass jede Zahl der Antwort im verlinkten Artikel steht (Gegenprobe mit falscher Zahl schlägt an). |
| 4 | 26.10.2026 | Säulenseite „Praxisverwaltungssysteme in Deutschland“: Sprungmarken (`id` an allen `h2`, Inhaltsleiste), CSV aller 41 erfassten Systeme mit Q4/Q3 2025 und Zulassungen (`tabellen/pvs-systeme-2025.csv`, erzeugt von `npm run daten`), `Dataset`-Schema mit Download, Link in `llms.txt` | **Datenfehler behoben:** Säulenseite und Datenherkunft nannten für die Zulassungen „Stand 19.10.2026“, Rohdaten und Artikel 21.10.2026; Werte stimmten. Neue Prüfung: beide Tabellen der Säulenseite gegen die Rohdaten (Werte, Sortierung, Zulassungen, Datum), Gegenprobe schlägt an. |
| 5 | 26.10.2026 | Keyword-Recherche (Google-Autovervollständigung) als `docs/KEYWORD-RECHERCHE.md`, Inhalte danach ausgerichtet | Säulenseite heißt jetzt „Übersicht 2025“ (Suche „praxisverwaltungssysteme übersicht“, keine Konkurrenz mit Post 1 „Marktanteile“); Post 3 mit Frage zu Psychotherapie-Software auf dem Mac; Post 7 und Glossar mit eArztbrief-Vergütung GOP 86900/86901 und Empfangspflicht seit 30.06.2024 (KBV-Seite, live geprüft); Glossar mit KIM-Adresse. Neue Artikelidee mit Nachfrage: Praxissoftware nach Fachrichtung (KBV-Berichte je Arztgruppe). |
| 6 | 26.10.2026 | Daten für die Suchlücke „Praxissoftware nach Fachrichtung“: KBV-Bericht „TOP 20 je Fachgruppe“ Q4/2025 für alle 23 Gruppen als `data/raw/pvs-kbv-arztgruppen.csv`, Recherche `recherche/pvs-arztgruppen.md`, Post 12 im Redaktionsplan | Befund: Bei Allgemeinmedizinern führt medatixx (1.892) vor MEDISTAR (1.857) und TURBOMED (1.850), T2med auf Platz 4. Gegenproben: Psychotherapeuten-Summe = 35.271 wie im Einzelbericht, kein System in den Gruppen über seinem Gesamtwert – beides jetzt in der Konsistenzprüfung. |
| 7 | 26.10.2026 | Zeitreihe für Post 12 aus archivierten KBV-Berichten (Webarchiv): Arztgruppe Allgemeinmediziner Q3/2020–Q4/2025, 12 Quartale, `data/raw/pvs-kbv-allgemeinmediziner.csv`; Datensatz `pvs-allgemeinmediziner` (Bar Race, zehn Systeme, Jahresende 2020–2025) mit Abschnitt in der Datenherkunft | Q4/2022 und Q4/2023 fehlen im Archiv: linear zwischen den nächsten belegten Quartalen, 20 von 60 Werten markiert. Gegenproben: KBV-Differenzspalte in allen Berichten stimmig, doppelt belegte Quartale gleich, Einzel- gegen Gesamtbericht Q4/Q3 2025 gleich, Datensatz gegen Rohdaten (alle zehn Systeme). Erst als Line Race geplant: Die Glätteprüfung fand 2 Sprünge, weil medatixx erst in den letzten Bildern überholt – deshalb Bar Race, kein Eingriff in den gemeinsamen Diagramm-Code. |
| 8 | 26.10.2026 | Artikelentwurf Post 12 `praxissoftware-allgemeinmediziner` (Suchnachfrage „praxissoftware hausarzt (vergleich)“, „allgemeinmedizin“), mit FAQ „Welche Praxissoftware nutzen Hausärzte?“ und ehrlicher Abgrenzung Allgemeinmediziner ≠ Hausärzte; Vorschaubild; verlinkt aus Post 2 und 4. Datenherkunft mit Article-Schema (neue Inhaltsprüfung aus dem Kern meldete das Fehlen) | Konsistenzprüfung prüft 10 Kennzahlen des Artikels und die Rangfolge (medatixx Platz 1 erst Q4/2025, Platz 3 im Vorquartal). Eine unbelegte Begründung und eine knapp falsche Formulierung („keines erreicht ein Zehntel“ – medatixx hat 10,006 %) vor dem Commit korrigiert. |
| 9 | 26.10.2026 | Säulenseite (live) um „Welche Software in welcher Fachgruppe führt“ ergänzt: 16 Arztgruppen mit mindestens 1.000 Installationen, Platz 1 und 2, Sprungmarke `#fachgruppen`, neue FAQ (sichtbar + FAQPage) „Welche Praxissoftware nutzen Allgemeinmediziner?“ | Der Inhalt aus Runde 6/7 wirkt damit sofort auf einer öffentlichen Seite, ohne auf Post 12 zu warten. Prüfung: Tabelle Zeile für Zeile gegen die Rohdaten, dazu die Textzahl „sieben der 16 Gruppen“ (beim Schreiben erst falsch „acht der 14“ – von der neuen Prüfung erfasst). |
| 10 | 26.10.2026 | `llms-full.txt` enthielt nur Live-Artikel (einen). Neues Profilfeld `llmsVollSeiten` (Kern): Säulenseite und Glossar stehen jetzt als Markdown mit Tabellen und vollen Links darin – 9 KB auf 28 KB | Für Antwortmaschinen die wichtigsten Seiten im Volltext, ohne HTML. Tiermedizin unverändert (`[]`, Ausgabe byte-gleich geprüft); beide Testläufe grün. |
| 11 | 26.10.2026 | Eigene Vorschaubilder für Säulenseite, Glossar, Datenherkunft und Über das Projekt (vorher Standardkarte); Kern: `og-bilder.mjs` rendert Profilseiten, der Build nutzt sie automatisch, mit Seitentitel als `og:image:alt`; Article-Schema der Säulenseite und Datenherkunft zeigt aufs eigene Bild | Beim Teilen auf LinkedIn zeigt die Übersichtsseite jetzt „116.954 Installationen …, ein Fünftel davon Psychotherapie-Software“. Tiermedizin-Build byte-gleich geprüft; Karte zu Post 10 nach der Korrektur „126 Zeilen“ neu erzeugt. |
| 12 | 26.10.2026 | Interne Verlinkung auf Begriffsebene: in acht Artikeln das erste Vorkommen eines Fachbegriffs mit seinem Glossar-Anker verknüpft (Archivierungs- und Wechselschnittstelle, LDT, GOP 40092, KIM, 1-Click-Abrechnung, Berufsausübungsgemeinschaft, Bundesarztregister, Prüfnummer, Arztgruppe); Glossar um „Arztgruppe“ ergänzt (18 Begriffe), mit Link auf die Fachgruppen-Tabelle | Stärkt das Glossar als Ziel für „Was ist …“-Fragen und gibt Lesern Kontext an der Stelle, wo der Begriff fällt. Links nicht in Überschriften oder Einleitungen. Neue Prüfung: jeder Link auf einen Glossar-Anker zeigt auf einen vorhandenen Begriff. |
| 13 | 26.10.2026 | Dataset-Schema für die Google-Datensatzsuche vervollständigt (Kern, beide Seiten): `inLanguage`, `isAccessibleForFree`, `keywords` aus den Suchbegriffen, `includedInDataCatalog` → Datenherkunft; Säulenseite ebenso. Profilfeld `datenLizenz` vorbereitet (leer) | Fehlt nur noch `license` – eine Entscheidung von Thomas, nicht des Codes; danach genügt ein Eintrag im Profil. Tests und Prüfungen beider Seiten grün. |
| 14 | 26.10.2026 | Abgleich gängiger SEO-Punkte: Brotkrumen, 404 mit Links, Feed-Hinweis, `lang`, Canonical – nur Brotkrumen fehlten auf den handgeschriebenen Seiten. Übersicht, Glossar und Datenherkunft tragen sie jetzt sichtbar (Stil wie Artikel) und als `BreadcrumbList` | Google zeigt den Pfad statt der URL im Suchergebnis; im Browser geprüft, 360 px ohne Überlauf. |
| 15 | 26.10.2026 | Gesamtprüfung über den Build: alle JSON-LD gültig, Titel ≤ 60, Descriptions ≤ 155, je Seite eine `h1`, Canonical überall, Sitemap mit lastmod. Externe Quellenlinks geprüft: **zwei KBV-Links waren tot (404)** – MVZ-Statistik → `/gesundheitsdaten/statistik-mvz`, PraxisBarometer → `/studien-und-berichte/praxisbarometer-digitalisierung`, in fünf Dateien ersetzt. LinkedIn antwortet Prüfprogrammen mit 999 (Bot-Sperre, kein Fehler) | Abschluss: Tests beider Seiten, beide Builds, `check:launch`, `check:content`, `check:links`, `check:daten`, `check:mobil` grün; Glätteprüfung 10 Datensätze, 0 Sprünge. |

## Ideenliste (nach erwartetem Nutzen)

- **Mehr Artikel live** (Entscheidung Thomas): Die Startseite trägt mit einem Artikel wenig Text, zehn fertige Entwürfe
  warten auf ihren LinkedIn-Termin. Der Redaktionsplan erlaubt, einen Artikel vor dem Post online zu stellen; das wäre der
  größte einzelne SEO-Hebel.

- **Datenlizenz festlegen** (Entscheidung Thomas): Ohne `license` im Dataset-Schema meldet Google Dataset Search eine
  Warnung; eine offene Lizenz für die eigenen Zusammenstellungen (z. B. CC BY 4.0) macht die Daten zitierfähig.
- Dataset-Schema ergänzen: `keywords`, `isAccessibleForFree`, `measurementTechnique`, `includedInDataCatalog`.
- Startseite: Kernzahlen als Text (nicht nur Grafik), `ItemList` der Artikel.
- Interne Verlinkung Säulenseite ↔ alle Artikel prüfen, Ankertexte mit Suchbegriff.
- `llms.txt`: Kernzahlen je Thema als Faktenliste, sobald weitere Artikel freigegeben sind.
- Autorenseite: E-E-A-T (Rolle, Erfahrung mit PVS-Schnittstellen, offen genannter Interessenkonflikt) prüfen.


## Ergebnis nach 15 Runden (26.10.2026)

- **Neue Inhalte:** Glossar mit 18 Begriffen (`DefinedTermSet`), Fachgruppen-Tabelle auf der Säulenseite, Post 12 (Allgemeinmediziner) mit Datensatz aus archivierten KBV-Berichten, Startseiten-FAQ für 11 Artikel, Keyword-Recherche.
- **Technik und Schema:** Vorschaubilder für alle Artikel und Profilseiten, Dataset-Schema mit Sprache, Zugang, Suchbegriffen und Datenkatalog, Brotkrumen auf allen Seiten, CSV der Säulenseite, `llms-full.txt` mit Säulenseite und Glossar.
- **Datenfehler gefunden und behoben:** Zulassungsstand 19.10. statt 21.10.; „126 Systeme“ statt „126 Zeilen“; zwei tote KBV-Links.
- **Neue Prüfungen:** Säulenseiten-Tabellen und Fachgruppen gegen Rohdaten, Startseiten-FAQ gegen Artikel, Glossar-Anker, Datenschutz-Pflichtangaben, Mobilprüfung gegen fremde Server.
- **Offen (Entscheidung Thomas):** Push, Datenlizenz (`datenLizenz` im Profil), Artikel vor dem LinkedIn-Post online stellen, Livegang (Domain, Repo, Deploy-Key) – erst danach Search Console und Live-Prüfungen.
## Lokales SEO-Audit vor dem Livegang (25.11.2026)

Gegen den Produktions-Build (`VITE_SITE_URL=https://humanmedizin-in-zahlen.org`, `npm run preview`), mit den Werkzeugen
des Plugins claude-seo 2.5.0 (parse_html, content_quality; agentic_check sperrt localhost und läuft nach dem Livegang).

| Bereich | Befund | Ergebnis |
|---|---|---|
| Technik (12 Seiten) | Titel 34–55, Beschreibungen 69–149 Zeichen; je eine h1; Canonical auf allen indexierbaren Seiten; Rechtstexte, 404, Studio, Export `noindex`; og:image überall | in Ordnung |
| Strukturierte Daten | Article + Dataset (CSV-Download) + BreadcrumbList; WebSite/DataCatalog mit Person (sameAs LinkedIn, Tiermedizin), DefinedTermSet im Glossar | in Ordnung; **Dataset ohne Lizenz** (Entscheidung Nutzer, Tiermedizin nutzt CC BY 4.0); FAQPage bleibt (seit 7.5.2026 kein Rich Result mehr, schadet nicht) |
| Bilder | schmales Standbild (Handy) mit `alt=""` – Beschreibung fehlte im Mobile-First-Index | **behoben im Kern** (build-artikel.mjs, Säulenseite) |
| Inhalt | content_quality 85–96, keine Füllwörter, keine KI-Muster; Übersicht nur 140 Wörter, weil erst ein Artikel live ist | **Entscheidung Nutzer:** Artikel 2–12 vorab online |
| GEO | robots.txt erlaubt alle Crawler, Sitemap verlinkt; llms.txt und llms-full.txt vorhanden | in Ordnung |
| Leistung | Startseite rund 70 KB (Standbild 33, Schrift 24, CSS 7), Grafiken per `loading="lazy"` | in Ordnung |
| Mobil | 320 und 360 px ohne Überlauf | in Ordnung |

## Runde nach dem Livegang (10.12.2026)

Ausgangslage live: Antwortzeit 0,15 s (GitHub Pages/Fastly), Lighthouse SEO/Barrierefreiheit/Best Practices 100, aber
im Suchindex nur Start und Übersicht (2 von 18 Seiten). Search Console per DNS-TXT bestätigt; keine eigene Messung
(`HUMAN_GA_ID`, `HUMAN_CF_BEACON` fehlen – Cloudflare Web Analytics zeigt deshalb fast nichts).

| Hebel | Ergebnis |
|---|---|
| Grafiken erst laden, wenn sie in die Nähe kommen (Kern) | TBT Artikel live 1.990 → 490 ms, Übersicht 230 ms, Score 72 → 88/95 |
| Formatierer-Cache, Textmessung (Kern) | 1,8 s weniger Rechenzeit je Grafik bei 4× gedrosselter CPU |
| Manrope-Ersatzschrift, Schrift-Preload | CLS 0,24 → 0 |
| IndexNow (Kern, beide Seiten) | alle URLs beider Seiten angenommen (202/200); jeder Deploy meldet geänderte Seiten |
| Tiermedizin verlinkt Humanmedizin (Fuß, Über-Seite, llms.txt, sameAs) | erster Link von einer etablierten Domain (56 Seiten im Index) |
| llms.txt „Kurze Antworten mit Zahl“ | 11 geprüfte Frage-Antwort-Paare mit Link für Antwortmaschinen |
| Post 10 heißt „KBV-Installationsstatistik: Was sie zählt und was nicht“ | Suchbegriff der Zielgruppe im Titel, Vorschaubild neu |
| KBV-Quelle geprüft | neuester Stand weiter 31.12.2025 (Datei vom 04.10.2026) – Seite aktuell |

**Offen, nur Thomas kann es:** Sitemap in der Search Console einreichen und die 18 URLs zur Indexierung beantragen;
Bing Webmaster Tools (Import aus der Search Console); `HUMAN_CF_BEACON` (Token aus Cloudflare Web Analytics) als
Repository-Variable setzen; Link von flexchange-medical.de (Fuß „Marktdaten“, FLX-Suite-Seite).

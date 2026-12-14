# Praxissoftware je Fachgruppe – KBV-Berichte je Arztgruppe (Recherche 26.10.2026)

Grundlage für Post 12 „Welche Praxissoftware Allgemeinmediziner nutzen“ (Redaktionsplan) und für Abschnitte der
Säulenseite. Daten: `sites/humanmedizin/data/raw/pvs-kbv-arztgruppen.csv` (460 Zeilen, nur belegte Werte).

## Quelle

KBV, „TOP 20 Systeme je Fachgruppe“, Installationsbestand gemäß ADT-Abrechnungen, Datenstand 31.12.2025, mit
Vorquartal 30.09.2025 und Differenz:
<https://update.kbv.de/ita-update/Service-Informationen/Installationsstatistiken/TOP_20_je_Fachgruppe.pdf>, abgerufen am
26.10.2026. Dieselben Zahlen stehen in den Einzelberichten `Arztgruppe_<Gruppe>.pdf` im selben Verzeichnis (geprüft für
Allgemeinmediziner). Ausgelesen mit `pdftotext -layout`; die Differenzspalte der KBV stimmt in 458 von 460 Zeilen mit
Q4 − Q3 überein (Ausnahmen: ORBIS bei Lungenärzten und x.concept bei Mund-Kiefer-Chirurgie, je 1 gegen 0 mit Differenz 0
– Kleinstwerte, unverändert übernommen).

## Gegenproben

- **Psychotherapeuten:** Summe der Top 20 = 35.271, derselbe Wert wie aus dem Einzelbericht (Abschnitt 6 von
  `pvs-kbv-historie.md`, in Post 3 verwendet).
- **Je System:** Die Summe eines Systems über alle Gruppen ist nie größer als sein Wert in der Gesamtliste. CGM MEDISTAR
  (9.617) und Medical Office (5.700) erscheinen vollständig, Elefant zu 10.845 von 10.967.
- **Elefant bei Psychotherapeuten:** 10.645 von 10.967 = 97 Prozent, wie in Post 3.
- **Alle Top 20 zusammen:** 109.464 von 116.954 Installationen; der Rest liegt in Systemen außerhalb der Top 20 je Gruppe.

## Ergebnisse (Q4/2025)

| Fachgruppe | Top 20 zusammen | Platz 1 | Platz 2 | Platz 3 |
|---|---|---|---|---|
| Allgemeinmediziner | 18.909 | medatixx 1.892 | CGM MEDISTAR BLACK PRO 1.857 | TURBOMED 1.850 |
| Internisten | 13.638 | CGM MEDISTAR BLACK PRO 1.493 | x.isynet 1.351 | TURBOMED 1.281 |
| Frauenärzte | 6.992 | CGM MEDISTAR BLACK PRO 1.643 | TURBOMED 748 | ORBIS 576 |
| Kinderärzte | 4.698 | CGM MEDISTAR BLACK PRO 677 | Medical Office 601 | TURBOMED 375 |
| Orthopäden | 3.737 | CGM MEDISTAR BLACK PRO 894 | x.isynet 401 | ORBIS 336 |
| Nervenärzte | 3.647 | TURBOMED 376 | x.isynet 353 | CGM MEDISTAR BLACK PRO 332 |
| Chirurgen | 2.729 | ORBIS 590 | CGM MEDISTAR BLACK PRO 259 | x.isynet 243 |
| Augenärzte | 2.670 | FIDUS 518 | CGM MEDISTAR BLACK PRO 506 | IFA-AUGENARZT 386 |
| HNO-Ärzte | 2.400 | CGM MEDISTAR BLACK PRO 427 | medatixx 292 | x.isynet 203 |
| Hautärzte | 2.078 | CGM MEDISTAR BLACK PRO 375 | tomedo 284 | TURBOMED 223 |
| Radiologen | 1.044 | medavis RIS 219 | ORBIS 185 | SAP 81 |
| Psychotherapeuten | 35.271 | Elefant 10.645 | psyprax 10.119 | Epikur 5.673 |

Alle 23 Gruppen in der CSV. Allgemeinmediziner weiter: T2med 1.737 (Platz 4), Medical Office 1.548, x.isynet 1.493,
x.concept 1.162, ALBIS 1.056, QUINCY WIN 1.018, tomedo 920.

## Fallen

1. **Arztgruppe ist nicht Versorgungsbereich.** „Allgemeinmediziner“ und „Praktiker“ sind getrennte KBV-Gruppen;
   hausärztlich tätige Internisten stehen bei den Internisten, zusammen mit fachärztlichen. Ein Titel mit „Hausärzte“
   verspräche mehr, als die Daten zeigen.
2. **Nur Top 20.** Die Gruppensumme ist ein Mindestwert, Anteile innerhalb der Gruppe deshalb „an den 20 größten Systemen“.
3. **Installationen, nicht Ärzte** – wie in der Gesamtstatistik; ein MVZ zählt einmal, in der Gruppe seiner Abrechnung.
4. **Krankenhaussysteme in Facharztgruppen** (ORBIS bei Chirurgen, Frauenärzten, Orthopäden): Klinikambulanzen und
   Krankenhaus-MVZ rechnen in diesen Gruppen ab.

## Zeitreihen der Facharztgruppen (15.12.2026)

`data/raw/pvs-kbv-fachaerzte.csv`: Frauenärzte, Kinderärzte, Orthopäden, Augenärzte, je 20 Systeme je Stichtag, 800
Werte. Quellen: Einzelberichte `Arztgruppe_<Name>.pdf` unter `update.kbv.de/ita-update/Service-Informationen/
Installationsstatistiken/` (aktuell, Datenstand 31.12.2025) und ältere Fassungen unter `www.kbv.de/media/sp/` über das
Webarchiv (`https://web.archive.org/web/<Zeitstempel>id_/<URL>` leitet auf den nächsten Schnappschuss; die CDX-API war
nicht erreichbar). Die URL jedes Werts steht in der Spalte `quelle_url`.

- Archivierte Datenstände: 31.12.2020 (nicht Frauenärzte), 31.12.2021 bzw. 31.03.2022, 31.03.2023, 30.06.2023,
  31.12.2024, 31.03.2025, 30.09.2025, 31.12.2025; Augenärzte zusätzlich 31.12.2023 und 31.03.2024.
- Auslesen mit `pdftotext -raw` (neues Format) bzw. `-layout` (Berichte 2020–2022, mit Prozentspalte). Formfeed und
  weiche Trennstriche entfernen, sonst fehlt die Zeile nach dem Seitenumbruch. Jeder Bericht muss 20 Zeilen ergeben.
- Gegenprobe: 30.09. und 31.12.2025 gleich dem Bericht „TOP 20 je Fachgruppe“ (160 von 160, `pruefe-konsistenz.mjs`).
  Internisten mit demselben Parser gegen die vorhandene Rohdatei: 160 von 160.
- Jahresende 2022 und 2023 linear zwischen den Nachbarquartalen (in `pvs-gerechnet.json`).

- Ergänzt 15.12.2026: Hautärzte, Urologen (Stichtage wie oben) und Nervenärzte (31.12.2020, 30.09./31.12.2021,
  31.03.2022, 31.12.2024, 2025); zusammen 1.380 Werte. Zwei Archivdateien waren abgeschnitten geladen (Hautärzte
  2024-06-26, HNO 2022-01-22) und mussten neu geholt werden: vor dem Auslesen `pdftotext` auf Fehler prüfen.

## Offen

- HNO-Ärzte: Ende 2024 (Bericht mit Datenstand 31.03.2025) ist nicht archiviert, deshalb noch keine Zeitreihe.
- Allgemeinmediziner: Line Race 2021–2025 ohne gerechnete Jahre, wenn sich Q4/2022 und Q4/2023 noch finden.

/**
 * Diagrammfarben von „Humanmedizin in Zahlen“, abgeleitet von den Farben der ärztlichen Verordnungen. Einzige Stelle
 * für die Serienfarben dieser Seite; samples/index.ts trägt keine Farbwerte (prüft scripts/pruefe-konsistenz.mjs).
 * Regeln und Prüfwerte: docs/DESIGN.md. Dieselben Werte stehen als Studio-Palette „Rezept“ in src/lib/palettes.ts.
 */
export const BLAU = '#2c46c8'
export const ROSA = '#ea6491'
export const GRUEN = '#0a7d58'
export const GELB = '#e8a917'
/** Zweites Produkt derselben Gruppe in einer Liniengrafik, nie ohne den Grundton daneben. */
export const HELLBLAU = '#8ea6f5'
export const HELLGRUEN = '#5fb894'
/** Nur ohne Blau in derselben Grafik: Die beiden sind bei Rotschwäche kaum zu trennen. */
export const VIOLETT = '#7a3fa8'
/** „Übrige“: tritt zurück, trägt keine Aussage. */
export const GRAU = '#a9abbd'

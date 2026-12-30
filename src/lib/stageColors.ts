import type { StageColors } from './export/compose'

/** Liest die Bühnenfarben aus den Brand-Tokens (CSS-Variablen). */
export function stageColors(theme: 'light' | 'dark'): StageColors {
  const cs = getComputedStyle(document.documentElement)
  const v = (n: string, fb: string) => cs.getPropertyValue(n).trim() || fb
  const t = theme === 'dark'
    ? { bg: v('--stage-bg-dark', '#0f1418'), fg: v('--stage-fg-dark', '#f2f4f7'), muted: v('--stage-muted-dark', '#98a2ad'), accent: v('--brand-accent', '#e36414') }
    : { bg: v('--stage-bg-light', '#ffffff'), fg: v('--stage-fg-light', '#1c2229'), muted: v('--stage-muted-light', '#6b7680'), accent: v('--brand-accent', '#e36414') }
  return { ...t, date: v(`--stage-date-${theme}`, ''), band: v('--stage-band', '') }
}

export function brandFontFamily(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--brand-font').trim() || 'system-ui, sans-serif'
}

/** Achse, Hilfslinien (`teilung`: die senkrechten im Balkenrennen) und Schrift im Diagramm. Ohne Tokens (und ohne Dokument, etwa im Test) gelten die Grautöne von „klar“. */
export function diagrammToene(theme: 'light' | 'dark'): { achse: string; gitter: string; teilung: string; text: string } {
  const cs = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement)
  const v = (n: string, fb: string) => cs?.getPropertyValue(`--chart-${n}-${theme}`).trim() || fb
  return theme === 'dark'
    ? { achse: v('achse', '#9aa3ad'), gitter: v('gitter', '#33383e'), teilung: v('gitter', '#3a3f45'), text: v('text', '#f2f4f7') }
    : { achse: v('achse', '#7a828c'), gitter: v('gitter', '#e6e9ed'), teilung: v('gitter', '#dfe3e8'), text: v('text', '#1c2229') }
}

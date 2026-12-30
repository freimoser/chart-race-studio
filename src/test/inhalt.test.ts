import { describe, expect, it } from 'vitest'
import { ankerAus, ergaenzeInhalt } from '@/content/inhalt'

const seite = (h2: string[]) => `<main><article><p class="meta">Über</p><h1>Titel</h1><p class="lead">x</p><p class="meta">Stand</p>${h2.join('<p>y</p>')}</article></main>`

describe('Inhaltsverzeichnis', () => {
  it('bildet Anker mit Umlauten und ohne Doppelte', () => {
    expect(ankerAus('Häufige Fragen', [])).toBe('haeufige-fragen')
    expect(ankerAus('Größe &amp; Maß', ['groesse-mass'])).toBe('groesse-mass-2')
  })
  it('setzt fehlende Anker, behält vorhandene und steht hinter der Meta-Zeile nach der h1', () => {
    const html = ergaenzeInhalt(seite(['<h2>Eins</h2>', '<h2 id="fest">Zwei</h2>', '<h2>Eins</h2>', '<h2>Vier <em>x</em></h2>']))
    expect(html).toContain('<h2 id="eins">Eins</h2>')
    expect(html).toContain('<h2 id="fest">Zwei</h2>')
    expect(html).toContain('<h2 id="eins-2">Eins</h2>')
    expect(html).toContain('<a href="#vier-x">Vier x</a>')
    expect(html.indexOf('Stand')).toBeLessThan(html.indexOf('class="inhalt"'))
    expect(html.indexOf('class="inhalt"')).toBeLessThan(html.indexOf('<h2'))
  })
  it('lässt kurze Seiten und Seiten mit Verzeichnis unverändert', () => {
    const kurz = seite(['<h2>Eins</h2>'])
    expect(ergaenzeInhalt(kurz)).toBe(kurz)
    const fertig = ergaenzeInhalt(seite(['<h2>A</h2>', '<h2>B</h2>', '<h2>C</h2>', '<h2>D</h2>']))
    expect(ergaenzeInhalt(fertig)).toBe(fertig)
  })
})

import { describe, expect, it } from 'vitest'
import { parseRoute } from '../lib/router.ts'
import { factsOf, fromQuery, matches, toQuery } from '../lib/facets.ts'
import type { CarModel } from '../components/ModelFinder.tsx'

describe('Adressen', () => {
  it('liest Pfad und Filter', () => {
    const r = parseRoute('discover/search?mk=Toyota&body=coupe')
    expect(r.path).toEqual(['discover'])
    expect(r.raw).toBe('discover?mk=Toyota&body=coupe')
    expect(r.query.get('mk')).toBe('Toyota')
  })
  it('leitet alte Adressen um', () => {
    expect(parseRoute('#/markets').path).toEqual(['discover'])
    expect(parseRoute('#/import/rechner').path[0]).toBe('import')
    expect(parseRoute('import/rules/de').path).toEqual(['import', 'rules', 'de'])
    expect(parseRoute('discover/partners').path).toEqual(['import', 'help'])
    expect(parseRoute('discover/rules/de').path).toEqual(['import', 'rules', 'de'])
    expect(parseRoute('own/simulator/abc').path).toEqual(['own', 'garage', 'abc', 'costs'])
    expect(parseRoute('own/passport').path).toEqual(['own'])
    expect(parseRoute('drive/roads').path).toEqual(['drive'])
    expect(parseRoute('drive/roads/stelvio').path).toEqual(['drive', 'roads', 'stelvio'])
    expect(parseRoute('drive/rent').path).toEqual(['drive', 'atlas'])
  })
  it('ignoriert Schrägstrich am Ende', () => {
    expect(parseRoute('drive/roads/stelvio/').path).toEqual(['drive', 'roads', 'stelvio'])
  })
})

describe('Suchfilter', () => {
  const supra: CarModel = { id: 'c-a80', n: 'Toyota Supra (A80)', mk: 'Toyota', md: 'Supra', y0: 1993, y1: 2002, cc: 'jp', cl: 'sports' }
  const f = factsOf(supra, { body: ['3-door liftback'], lay: ['Front-engine, rear-wheel-drive'], tr: ['6-speed manual', '4-speed automatic'], cc: [2997, 2997], kg: [1410, 1570] })
  it('erkennt Merkmale aus der Infobox', () => {
    expect(f.body.has('hatch')).toBe(true)
    expect(f.drive.has('rwd')).toBe(true)
    expect(f.drive.has('mid')).toBe(false)
    expect(f.manual && f.auto).toBe(true)
  })
  it('filtert nach Herkunft, Baujahr und Antrieb', () => {
    expect(matches(supra, { cc: 'jp', drv: 'rwd', y0: '1990', y1: '1999' }, f, true, 2026)).toBe(true)
    expect(matches(supra, { drv: 'awd' }, f, true, 2026)).toBe(false)
    expect(matches(supra, { old: '1' }, f, true, 2026)).toBe(true)
    expect(matches(supra, { ccm: 's' }, f, true, 2026)).toBe(false)
  })
  it('erkennt Frontmittelmotor nicht als Mittelmotor', () => {
    const rx8 = factsOf(supra, { lay: ['Front mid-engine, rear-wheel-drive'] })
    expect(rx8.drive.has('mid')).toBe(false)
    expect(factsOf(supra, { lay: ['Rear mid-engine, rear-wheel-drive'] }).drive.has('mid')).toBe(true)
  })
  it('schreibt Filter in die Adresse und zurück', () => {
    const q = toQuery({ mk: 'Mazda', foto: '1', unbekannt: 'x' })
    expect(q).toBe('?mk=Mazda&foto=1')
    expect(fromQuery(new URLSearchParams(q))).toEqual({ mk: 'Mazda', foto: '1' })
  })
})

// Filter der Fahrzeugsuche: Merkmale je Modell aus Katalog und technischen Daten (Wikipedia-Infobox).
// Alles, was nicht eindeutig in den Daten steht, bleibt leer und fällt bei gesetztem Filter heraus.
import type { CarModel } from '../components/ModelFinder.tsx'
import type { Spec } from './specs.ts'

export type Body = 'coupe' | 'cab' | 'estate' | 'hatch' | 'sedan' | 'suv' | 'pickup' | 'van'
export type Drive = 'fwd' | 'rwd' | 'awd' | 'mid'
export type Facts = { body: Set<Body>; drive: Set<Drive>; manual: boolean; auto: boolean; ccm?: number; kg?: number }

const BODY: [Body, RegExp][] = [
  ['coupe', /coup/],
  ['cab', /convertible|cabrio|roadster|spider|spyder|targa|barchetta/],
  ['estate', /estate|wagon|touring|shooting|avant|variant|break/],
  ['hatch', /hatchback|liftback/],
  ['sedan', /sedan|saloon|berlina/],
  ['suv', /suv|sport utility|off-road|crossover/],
  ['pickup', /pickup|pick-up|\bute\b/],
  ['van', /\bvan\b|mpv|minivan|people carrier/],
]
const DRIVE: [Drive, RegExp][] = [
  ['awd', /four-wheel|all-wheel|4wd|awd|4x4|quattro|4matic|xdrive/],
  ['mid', /(^|[^t] )(rear[- ])?mid[- ]engine|rear mid|mid-ship|midship/],
  ['rwd', /rear-wheel/],
  ['fwd', /front-wheel/],
]

export function factsOf(m: CarModel, s?: Spec): Facts {
  const body = new Set<Body>()
  const drive = new Set<Drive>()
  const b = (s?.body ?? []).join(' ').toLowerCase()
  const l = (s?.lay ?? []).join(' ').toLowerCase()
  const t = (s?.tr ?? []).join(' ').toLowerCase()
  for (const [k, r] of BODY) if (r.test(b)) body.add(k)
  if (m.cl === 'suv') body.add('suv')
  if (m.cl === 'pickup') body.add('pickup')
  if (m.cl === 'van') body.add('van')
  for (const [k, r] of DRIVE) if (r.test(l)) drive.add(k)
  return { body, drive, manual: /manual/.test(t), auto: /automatic|cvt|dual-clutch|dct|sequential|tiptronic|steptronic|pdk/.test(t), ccm: s?.cc?.[0], kg: s?.kg?.[0] }
}

/** Filter wie in der Adresse: q, mk, cc, cl, y0, y1, body, drv, gb, ccm, kg, foto, old, sort */
export type Filters = Record<string, string>

export const FILTER_KEYS = ['q', 'mk', 'cc', 'cl', 'y0', 'y1', 'body', 'drv', 'gb', 'ccm', 'kg', 'foto', 'old', 'sort'] as const
export const fromQuery = (q: URLSearchParams): Filters => Object.fromEntries(FILTER_KEYS.filter((k) => q.get(k)).map((k) => [k, q.get(k)!.slice(0, 60)]))
export const toQuery = (f: Filters) => {
  const p = new URLSearchParams()
  for (const k of FILTER_KEYS) if (f[k]) p.set(k, f[k])
  const s = p.toString()
  return s ? '?' + s : ''
}

/** Hubraum-Klassen in cm³ */
export const CCM_BANDS: Record<string, [number, number]> = { s: [0, 1400], m: [1400, 2500], l: [2500, 4000], x: [4000, 99999] }

export function matches(m: CarModel, f: Filters, facts: Facts | undefined, hasPhoto: boolean, year: number): boolean {
  if (f.mk && m.mk !== f.mk) return false
  if (f.cc && m.cc !== f.cc) return false
  if (f.cl && m.cl !== f.cl) return false
  if (f.y0 && (m.y1 || m.y0 || 0) < +f.y0 && !(m.y0 && !m.y1 && year >= +f.y0)) return false
  if (f.y1 && (m.y0 ?? 9999) > +f.y1) return false
  if (f.old && (m.y0 ?? 9999) > year - 30) return false
  if (f.foto && !hasPhoto) return false
  if (f.body && !facts?.body.has(f.body as Body)) return false
  if (f.drv && !facts?.drive.has(f.drv as Drive)) return false
  if (f.gb === 'manual' && !facts?.manual) return false
  if (f.gb === 'auto' && !facts?.auto) return false
  if (f.ccm) {
    const b = CCM_BANDS[f.ccm]
    if (!b || facts?.ccm === undefined || facts.ccm < b[0] || facts.ccm >= b[1]) return false
  }
  if (f.kg && (facts?.kg === undefined || facts.kg > +f.kg)) return false
  return true
}

export const SORTS = ['rel', 'new', 'old', 'az', 'ccm', 'light'] as const
export function sortList(list: CarModel[], sort: string, facts: (m: CarModel) => Facts | undefined): CarModel[] {
  const by = (fn: (m: CarModel) => number) => [...list].sort((a, b) => fn(a) - fn(b))
  if (sort === 'new') return by((m) => -(m.y0 ?? 0))
  if (sort === 'old') return by((m) => m.y0 ?? 9999)
  if (sort === 'az') return [...list].sort((a, b) => a.n.localeCompare(b.n))
  if (sort === 'ccm') return by((m) => -(facts(m)?.ccm ?? 0))
  if (sort === 'light') return by((m) => facts(m)?.kg ?? 99999)
  return list
}

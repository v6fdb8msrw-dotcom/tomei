// Fahrzeugsuche wie bei einem großen Portal: Suchfeld, Filterleiste (am Handy als Blatt), aktive Filter als Chips,
// Sortierung, Merken, Vergleichen (bis 3) und gespeicherte Suchen. Alle Filter stehen in der Adresse und lassen sich teilen.
import { BookmarkPlus, Check, GitCompareArrows, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { DIR_COUNTRY } from '../data/directory.ts'
import { useT } from '../i18n/i18n.ts'
import { CCM_BANDS, SORTS, factsOf, matches, sortList, toQuery, type Facts, type Filters } from '../lib/facets.ts'
import { href, navigate } from '../lib/router.ts'
import { loadSpecs, specsIfLoaded, type Spec } from '../lib/specs.ts'
import { addVehicle, getState, setSettings, useStore } from '../store/store.ts'
import { CLASS_LABEL, catalogueIfLoaded, loadCatalogue, loadPhotos, modelThumb, norm, photosIfLoaded, score, type CarModel, type ModelPhotos } from './ModelFinder.tsx'

const YEAR = new Date().getFullYear()
const PAGE = 24

const BODY_LABEL = { coupe: ['Coupé', 'Coupé'], cab: ['Cabrio & Roadster', 'Convertible & roadster'], estate: ['Kombi', 'Estate'], hatch: ['Schrägheck', 'Hatchback'], sedan: ['Limousine', 'Saloon'], suv: ['SUV & Gelände', 'SUV & off-road'], pickup: ['Pickup', 'Pickup'], van: ['Van', 'MPV'] } as const
const DRIVE_LABEL = { rwd: ['Hinterrad', 'Rear-wheel'], fwd: ['Vorderrad', 'Front-wheel'], awd: ['Allrad', 'All-wheel'], mid: ['Mittelmotor', 'Mid-engine'] } as const
const CCM_LABEL = { s: ['bis 1,4 l', 'up to 1.4 l'], m: ['1,4–2,5 l', '1.4–2.5 l'], l: ['2,5–4 l', '2.5–4 l'], x: ['über 4 l', 'over 4 l'] } as const
const SORT_LABEL: Record<(typeof SORTS)[number], [string, string]> = { rel: ['Beste Treffer', 'Best match'], new: ['Baujahr: neueste', 'Year: newest'], old: ['Baujahr: älteste', 'Year: oldest'], az: ['Name A–Z', 'Name A–Z'], ccm: ['Hubraum: größter', 'Engine: largest'], light: ['Gewicht: leichtester', 'Weight: lightest'] }
const DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020]

export function SearchPortal({ query }: { query: Filters }) {
  const { tx, L, lang, locale } = useT()
  const pick = (x: readonly [string, string]) => (lang === 'en' ? x[1] : x[0])
  const [all, setAll] = useState<CarModel[] | null>(catalogueIfLoaded)
  const [pics, setPics] = useState<ModelPhotos>(photosIfLoaded() ?? {})
  const [specs, setSpecs] = useState<Record<string, Spec> | null>(specsIfLoaded)
  const [shown, setShown] = useState(PAGE)
  const [sheet, setSheet] = useState(false)
  const [text, setText] = useState(query.q ?? '')
  const vehicles = useStore((s) => s.vehicles)
  const compare = useStore((s) => s.settings.compare ?? [])
  const searches = useStore((s) => s.settings.searches ?? [])
  const f = query

  useEffect(() => {
    let alive = true
    loadCatalogue().then((c) => alive && setAll(c))
    loadPhotos().then((x) => alive && setPics(x))
    loadSpecs().then((x) => alive && setSpecs(x))
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => setShown(PAGE), [toQuery(f)])
  // Suchtext verzögert in die Adresse schreiben (beim Tippen nicht bei jedem Buchstaben)
  useEffect(() => {
    if ((f.q ?? '') === text) return
    const t = setTimeout(() => set({ q: text }), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  const set = (patch: Filters) => {
    const next = { ...f, ...patch }
    for (const k of Object.keys(next)) if (!next[k]) delete next[k]
    navigate('discover/search' + toQuery(next), { replace: true })
  }
  const factCache = useMemo(() => new Map<string, Facts>(), [specs])
  const facts = (m: CarModel) => {
    if (!specs) return undefined
    let x = factCache.get(m.id)
    if (!x) factCache.set(m.id, (x = factsOf(m, specs[m.id])))
    return x
  }
  const hasPhoto = (m: CarModel) => !!pics[m.id]?.length

  const list = useMemo(() => {
    if (!all) return []
    const words = norm(f.q ?? '').split(' ').filter(Boolean)
    let out = all.filter((m) => matches(m, f, facts(m), hasPhoto(m), YEAR))
    if (words.length)
      out = out
        .map((m) => ({ m, s: score(m, words) }))
        .filter((x) => x.s >= 0)
        .sort((a, b) => b.s - a.s)
        .map((x) => x.m)
    else if (!f.sort || f.sort === 'rel') out = [...out].sort((a, b) => Number(hasPhoto(b)) - Number(hasPhoto(a)))
    return f.sort && f.sort !== 'rel' ? sortList(out, f.sort, facts) : out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, pics, specs, toQuery(f)])

  const makes = useMemo(() => {
    const c = new Map<string, number>()
    for (const m of all ?? []) c.set(m.mk, (c.get(m.mk) ?? 0) + 1)
    return [...c].sort((a, b) => a[0].localeCompare(b[0]))
  }, [all])
  const countries = useMemo(() => [...new Set((all ?? []).map((m) => m.cc))].filter((c) => DIR_COUNTRY[c]), [all])

  // aktive Filter als Chips
  const chips: { k: string; label: string }[] = []
  if (f.mk) chips.push({ k: 'mk', label: f.mk })
  if (f.cc) chips.push({ k: 'cc', label: `${DIR_COUNTRY[f.cc]?.flag ?? ''} ${DIR_COUNTRY[f.cc] ? L(DIR_COUNTRY[f.cc].name) : f.cc}` })
  if (f.cl && CLASS_LABEL[f.cl]) chips.push({ k: 'cl', label: L(CLASS_LABEL[f.cl]) })
  if (f.body && f.body in BODY_LABEL) chips.push({ k: 'body', label: pick(BODY_LABEL[f.body as keyof typeof BODY_LABEL]) })
  if (f.drv && f.drv in DRIVE_LABEL) chips.push({ k: 'drv', label: pick(DRIVE_LABEL[f.drv as keyof typeof DRIVE_LABEL]) })
  if (f.gb) chips.push({ k: 'gb', label: f.gb === 'manual' ? tx('Schaltgetriebe', 'Manual') : tx('Automatik', 'Automatic') })
  if (f.y0 || f.y1) chips.push({ k: 'y', label: `${f.y0 ?? '…'}–${f.y1 ?? '…'}` })
  if (f.ccm && f.ccm in CCM_LABEL) chips.push({ k: 'ccm', label: pick(CCM_LABEL[f.ccm as keyof typeof CCM_LABEL]) })
  if (f.kg) chips.push({ k: 'kg', label: tx(`bis ${(+f.kg).toLocaleString(locale)} kg`, `up to ${(+f.kg).toLocaleString(locale)} kg`) })
  if (f.old) chips.push({ k: 'old', label: tx('ab 30 Jahre (H-Kennzeichen)', '30+ years (classic)') })
  if (f.foto) chips.push({ k: 'foto', label: tx('mit Foto', 'with photo') })
  const drop = (k: string) => set(k === 'y' ? { y0: '', y1: '' } : { [k]: '' })
  const reset = () => (setText(''), navigate('discover/search', { replace: true }))

  const saveSearch = () => {
    const name = [f.q, ...chips.map((c) => c.label)].filter(Boolean).join(' · ').slice(0, 80) || tx('Alle Modelle', 'All models')
    const rest = searches.filter((s) => toQuery(s.f) !== toQuery(f))
    setSettings({ searches: [{ name, f: { ...f } }, ...rest].slice(0, 20) })
  }
  const saved = searches.some((s) => toQuery(s.f) === toQuery(f))
  const toggleCompare = (id: string) => {
    const c = getState().settings.compare ?? []
    setSettings({ compare: c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-3) })
  }
  const inGarage = (m: CarModel) => vehicles.find((v) => v.modelId === m.id || norm(`${v.make} ${v.model}`) === norm(`${m.mk} ${m.md}`))
  const years = (m: CarModel) => (m.y0 ? `${m.y0}${m.y1 && m.y1 !== m.y0 ? '–' + m.y1 : m.y1 ? '' : '–'}` : '')
  const factLine = (m: CarModel) => {
    const x = facts(m)
    if (!x) return ''
    const order: (keyof typeof DRIVE_LABEL)[] = ['mid', 'rwd', 'fwd', 'awd']
    const d = order.filter((k) => x.drive.has(k)).map((k) => pick(DRIVE_LABEL[k])).join(' / ')
    return [x.ccm ? (x.ccm / 1000).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' l' : '', x.kg ? x.kg.toLocaleString(locale) + ' kg' : '', d].filter(Boolean).join(' · ')
  }

  const Seg = ({ k, opts }: { k: string; opts: [string, string][] }) => (
    <div className="sp-seg" role="group">
      {opts.map(([v, l]) => (
        <button key={v} className={'chip' + ((f[k] ?? '') === v ? ' on' : '')} aria-pressed={(f[k] ?? '') === v} onClick={() => set({ [k]: (f[k] ?? '') === v ? '' : v })}>
          {l}
        </button>
      ))}
    </div>
  )

  const filters = (
    <div className="sp-filters">
      <label className="sp-field">
        <span>{tx('Marke', 'Make')}</span>
        <select className="input" value={f.mk ?? ''} onChange={(e) => set({ mk: e.target.value })}>
          <option value="">{tx('Alle Marken', 'All makes')}</option>
          {makes.map(([mk, n]) => (
            <option key={mk} value={mk}>
              {mk} ({n})
            </option>
          ))}
        </select>
      </label>
      <label className="sp-field">
        <span>{tx('Herkunft', 'Origin')}</span>
        <select className="input" value={f.cc ?? ''} onChange={(e) => set({ cc: e.target.value })}>
          <option value="">{tx('Alle Länder', 'All countries')}</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {DIR_COUNTRY[c].flag} {L(DIR_COUNTRY[c].name)}
            </option>
          ))}
        </select>
      </label>
      <label className="sp-field">
        <span>{tx('Klasse', 'Class')}</span>
        <select className="input" value={f.cl ?? ''} onChange={(e) => set({ cl: e.target.value })}>
          <option value="">{tx('Alle Klassen', 'All classes')}</option>
          {Object.entries(CLASS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {L(v)}
            </option>
          ))}
        </select>
      </label>
      <div className="sp-field">
        <span>{tx('Baujahr', 'Year')}</span>
        <div className="sp-pair">
          <select className="input" value={f.y0 ?? ''} onChange={(e) => set({ y0: e.target.value })} aria-label={tx('Baujahr von', 'Year from')}>
            <option value="">{tx('von', 'from')}</option>
            {DECADES.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select className="input" value={f.y1 ?? ''} onChange={(e) => set({ y1: e.target.value })} aria-label={tx('Baujahr bis', 'Year to')}>
            <option value="">{tx('bis', 'to')}</option>
            {DECADES.map((y) => (
              <option key={y} value={y + 9}>
                {y + 9}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="sp-field">
        <span>{tx('Karosserie', 'Body')}</span>
        <Seg k="body" opts={Object.entries(BODY_LABEL).map(([k, v]) => [k, pick(v)])} />
      </div>
      <div className="sp-field">
        <span>{tx('Antrieb', 'Drive')}</span>
        <Seg k="drv" opts={Object.entries(DRIVE_LABEL).map(([k, v]) => [k, pick(v)])} />
      </div>
      <div className="sp-field">
        <span>{tx('Getriebe', 'Gearbox')}</span>
        <Seg
          k="gb"
          opts={[
            ['manual', tx('Schaltgetriebe', 'Manual')],
            ['auto', tx('Automatik', 'Automatic')],
          ]}
        />
      </div>
      <div className="sp-field">
        <span>{tx('Hubraum', 'Engine size')}</span>
        <Seg k="ccm" opts={Object.keys(CCM_BANDS).map((k) => [k, pick(CCM_LABEL[k as keyof typeof CCM_LABEL])])} />
      </div>
      <label className="sp-field">
        <span>{tx('Leergewicht bis', 'Kerb weight up to')}</span>
        <select className="input" value={f.kg ?? ''} onChange={(e) => set({ kg: e.target.value })}>
          <option value="">{tx('egal', 'any')}</option>
          {[900, 1100, 1300, 1500, 1800, 2200].map((k) => (
            <option key={k} value={k}>
              {k.toLocaleString(locale)} kg
            </option>
          ))}
        </select>
      </label>
      <label className="cf-toggle">
        <span className="switch">
          <input type="checkbox" checked={!!f.old} onChange={(e) => set({ old: e.target.checked ? '1' : '' })} />
          <span />
        </span>
        {tx('Nur ab 30 Jahre (H-Kennzeichen)', 'Only 30+ years (classic)')}
      </label>
      <label className="cf-toggle">
        <span className="switch">
          <input type="checkbox" checked={!!f.foto} onChange={(e) => set({ foto: e.target.checked ? '1' : '' })} />
          <span />
        </span>
        {tx('Nur mit Foto', 'Only with photo')}
      </label>
      <p className="muted small">{tx('Karosserie, Antrieb, Getriebe, Hubraum und Gewicht stammen aus der Infobox der englischen Wikipedia. Modelle ohne Angabe fallen bei diesen Filtern heraus.', 'Body, drive, gearbox, engine size and weight come from the English Wikipedia infobox. Models without data drop out with these filters.')}</p>
    </div>
  )

  return (
    <div className="sp">
      <div className="sp-top">
        <label className="sp-search">
          <Search size={19} />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={tx('Modell, z. B. Porsche 911', 'Model, e.g. Porsche 911')} aria-label={tx('Modell suchen', 'Search model')} autoComplete="off" />
          {text && (
            <button className="icon-btn" onClick={() => setText('')} aria-label={tx('Leeren', 'Clear')}>
              <X size={15} />
            </button>
          )}
        </label>
        <button className="btn sp-sheet-btn" onClick={() => setSheet(true)}>
          <SlidersHorizontal size={16} /> {tx('Filter', 'Filters')} {chips.length > 0 && <b className="sp-count">{chips.length}</b>}
        </button>
      </div>

      {searches.length > 0 && (
        <div className="sp-saved" aria-label={tx('Gespeicherte Suchen', 'Saved searches')}>
          <span className="muted small">{tx('Gespeichert:', 'Saved:')}</span>
          {searches.map((s) => (
            <span key={s.name + toQuery(s.f)} className="sp-saved-chip">
              <a href={href('discover/search' + toQuery(s.f))} onClick={() => setText(s.f.q ?? '')}>
                {s.name}
              </a>
              <button aria-label={tx('Gespeicherte Suche löschen', 'Delete saved search')} onClick={() => setSettings({ searches: searches.filter((x) => x !== s) })}>
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="sp-body">
        <aside className="sp-aside gcard" aria-label={tx('Filter', 'Filters')}>
          {filters}
        </aside>
        <div className="sp-results">
          <div className="sp-bar">
            <b className="sp-total">{all ? tx(`${list.length.toLocaleString(locale)} Modelle`, `${list.length.toLocaleString(locale)} models`) : '…'}</b>
            <div className="sp-bar-tools">
              <button className={'btn small' + (saved ? ' on' : '')} onClick={saveSearch} disabled={saved}>
                {saved ? <Check size={14} /> : <BookmarkPlus size={14} />} {saved ? tx('Gespeichert', 'Saved') : tx('Suche speichern', 'Save search')}
              </button>
              <label className="sp-sort">
                <span className="sr-only">{tx('Sortieren', 'Sort')}</span>
                <select className="input" value={f.sort ?? 'rel'} onChange={(e) => set({ sort: e.target.value === 'rel' ? '' : e.target.value })}>
                  {SORTS.map((s) => (
                    <option key={s} value={s}>
                      {pick(SORT_LABEL[s])}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          {chips.length > 0 && (
            <div className="sp-chips">
              {chips.map((c) => (
                <button key={c.k} className="sp-chip" onClick={() => drop(c.k)} aria-label={tx(`Filter ${c.label} entfernen`, `Remove filter ${c.label}`)}>
                  {c.label} <X size={13} />
                </button>
              ))}
              <button className="link-btn" onClick={reset}>
                {tx('Alle zurücksetzen', 'Reset all')}
              </button>
            </div>
          )}

          {all && list.length === 0 && (
            <div className="sp-empty gcard">
              <b>{tx('Kein Modell passt zu allen Filtern.', 'No model matches all filters.')}</b>
              <p className="muted">{tx('Nimm einen Filter heraus oder such nach einem anderen Namen.', 'Remove a filter or search for another name.')}</p>
              <button className="btn" onClick={reset}>
                {tx('Filter zurücksetzen', 'Reset filters')}
              </button>
            </div>
          )}

          <div className="mt-grid sp-grid">
            {!all && Array.from({ length: 8 }, (_, i) => <div key={i} className="mt sp-skel" aria-hidden />)}
            {list.slice(0, shown).map((m, i) => {
              const have = inGarage(m)
              const cmp = compare.includes(m.id)
              return (
                <motion.article key={m.id} className="mt" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(i % PAGE, 12) * 0.025 }}>
                  <a href={href('discover/models/' + m.id)}>
                    <div className="mt-img" data-vt={'model-' + m.id}>
                      {hasPhoto(m) ? <img src={modelThumb(m.id)} alt="" loading="lazy" /> : <span>{m.mk}</span>}
                    </div>
                    <div className="mt-body">
                      <small>
                        {DIR_COUNTRY[m.cc]?.flag ?? '🌍'} {m.mk} · {years(m)}
                      </small>
                      <b>{m.n.startsWith(m.mk + ' ') ? m.n.slice(m.mk.length + 1) : m.md}</b>
                      {factLine(m) && <span className="mt-facts">{factLine(m)}</span>}
                    </div>
                  </a>
                  <div className="mt-actions">
                    <button className={'icon-btn mt-save' + (have ? ' on' : '')} aria-label={have ? tx('In der Garage', 'In garage') : tx('Merken', 'Save')} title={have ? tx('In der Garage', 'In garage') : tx('Merken', 'Save')} onClick={() => !have && addVehicle({ make: m.mk, model: m.md, year: m.y0, status: 'dream', market: m.cc, modelId: m.id, source: 'finder' })}>
                      {have ? <Check size={16} /> : <Plus size={16} />}
                    </button>
                    <button className={'icon-btn mt-cmp' + (cmp ? ' on' : '')} aria-pressed={cmp} aria-label={tx('Vergleichen', 'Compare')} title={tx('Vergleichen', 'Compare')} onClick={() => toggleCompare(m.id)}>
                      <GitCompareArrows size={15} />
                    </button>
                  </div>
                </motion.article>
              )
            })}
          </div>
          {list.length > shown && (
            <div className="row center">
              <button className="btn" onClick={() => setShown((s) => s + PAGE * 2)}>
                {tx(`Mehr zeigen (${(list.length - shown).toLocaleString(locale)} weitere)`, `Show more (${(list.length - shown).toLocaleString(locale)} more)`)}
              </button>
            </div>
          )}
          <p className="muted small">{tx('Modelle und Bauzeiten aus Wikidata (CC0) und der englischen Wikipedia.', 'Models and years from Wikidata (CC0) and English Wikipedia.')}</p>
        </div>
      </div>

      <AnimatePresence>
        {sheet && (
          <motion.div className="sp-sheet-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && setSheet(false)}>
            <motion.div className="sp-sheet" role="dialog" aria-modal="true" aria-label={tx('Filter', 'Filters')} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
              <div className="sp-sheet-head">
                <b>{tx('Filter', 'Filters')}</b>
                <button className="icon-btn" onClick={() => setSheet(false)} aria-label={tx('Schließen', 'Close')}>
                  <X size={18} />
                </button>
              </div>
              {filters}
              <div className="sp-sheet-foot">
                <button className="link-btn" onClick={reset}>
                  {tx('Zurücksetzen', 'Reset')}
                </button>
                <button className="btn primary" onClick={() => setSheet(false)}>
                  {tx(`${list.length.toLocaleString(locale)} Modelle anzeigen`, `Show ${list.length.toLocaleString(locale)} models`)}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {compare.length > 0 && (
          <motion.div className="sp-tray" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', stiffness: 360, damping: 32 }}>
            <div className="sp-tray-items">
              {compare.map((id) => {
                const m = all?.find((x) => x.id === id)
                return (
                  <span key={id} className="sp-tray-item">
                    {pics[id]?.length ? <img src={modelThumb(id)} alt="" /> : null}
                    <small>{m?.n ?? id}</small>
                    <button aria-label={tx('Aus dem Vergleich nehmen', 'Remove from comparison')} onClick={() => toggleCompare(id)}>
                      <X size={12} />
                    </button>
                  </span>
                )
              })}
            </div>
            <a className={'btn primary' + (compare.length < 2 ? ' disabled' : '')} href={href('discover/compare')} aria-disabled={compare.length < 2}>
              <GitCompareArrows size={15} /> {compare.length < 2 ? tx('Noch eins wählen', 'Pick one more') : tx(`${compare.length} vergleichen`, `Compare ${compare.length}`)}
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

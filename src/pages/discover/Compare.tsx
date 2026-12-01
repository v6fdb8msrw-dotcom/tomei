// Modellvergleich: bis zu drei Modelle aus der Suche nebeneinander (Bauzeit, Herkunft, Technik, Maße, typische Schwächen).
import { ArrowRight, Plus, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { CLASS_LABEL, loadCatalogue, loadPhotos, modelThumb, type CarModel, type ModelPhotos } from '../../components/ModelFinder.tsx'
import { EASE, EmptyState, PageHead, img } from '../../components/ui.tsx'
import { DIR_COUNTRY } from '../../data/directory.ts'
import { weakSpotsFor } from '../../data/weakspots.ts'
import { useT } from '../../i18n/i18n.ts'
import { href } from '../../lib/router.ts'
import { loadSpecs, rangeText, specText, type Spec } from '../../lib/specs.ts'
import { setSettings, useStore } from '../../store/store.ts'

export function ComparePage() {
  const { tx, L, lang, locale } = useT()
  const ids = useStore((s) => s.settings.compare ?? [])
  const [data, setData] = useState<{ cat: CarModel[]; specs: Record<string, Spec>; pics: ModelPhotos } | null>(null)
  useEffect(() => {
    let alive = true
    Promise.all([loadCatalogue(), loadSpecs(), loadPhotos()]).then(([cat, specs, pics]) => alive && setData({ cat, specs, pics }))
    return () => {
      alive = false
    }
  }, [])
  const head = (
    <PageHead
        compact
      eyebrow={tx('Discover · Vergleich', 'Discover · Compare')}
      title={
        <>
          {tx('Nebeneinander ', 'Side by ')}
          <em>{tx('verglichen.', 'side.')}</em>
        </>
      }
      sub={tx('Bis zu drei Modelle aus der Fahrzeugsuche. Technische Daten aus der Infobox der englischen Wikipedia, als Spanne über alle Versionen.', 'Up to three models from the vehicle search. Specs from the English Wikipedia infobox, as a range across all versions.')}
      image={img('cars/esprit')}
    />
  )
  if (!ids.length)
    return (
      <>
        {head}
        <section className="section">
          <EmptyState title={tx('Noch nichts im Vergleich.', 'Nothing to compare yet.')} text={tx('Tipp in der Fahrzeugsuche bei einem Modell auf das Vergleichen-Symbol.', 'Tap the compare icon on a model in the vehicle search.')} actions={[{ to: 'discover/search', label: tx('Zur Fahrzeugsuche', 'Go to vehicle search'), primary: true }]} />
        </section>
      </>
    )
  if (!data) return head
  const models = ids.map((id) => data.cat.find((m) => m.id === id)).filter((m): m is CarModel => !!m)
  const sp = (m: CarModel) => data.specs[m.id]
  const list = (xs: string[] | undefined, n = 3) => (xs?.length ? xs.slice(0, n).map((x) => specText(x, lang)).join(' · ') + (xs.length > n ? ' …' : '') : '–')
  const mm = (r: [number, number] | undefined) => rangeText(r, locale) ?? '–'
  const rows: { l: string; f: (m: CarModel) => string }[] = [
    { l: tx('Bauzeit', 'Built'), f: (m) => (m.y0 ? `${m.y0}–${m.y1 ?? tx('heute', 'today')}` : '–') },
    { l: tx('Herkunft', 'Origin'), f: (m) => `${DIR_COUNTRY[m.cc]?.flag ?? ''} ${DIR_COUNTRY[m.cc] ? L(DIR_COUNTRY[m.cc].name) : m.cc}` },
    { l: tx('Klasse', 'Class'), f: (m) => (m.cl && CLASS_LABEL[m.cl] ? L(CLASS_LABEL[m.cl]) : '–') },
    { l: tx('Motoren', 'Engines'), f: (m) => list(sp(m)?.eng) },
    { l: tx('Hubraum (cm³)', 'Displacement (cc)'), f: (m) => mm(sp(m)?.cc) },
    { l: tx('Leergewicht (kg)', 'Kerb weight (kg)'), f: (m) => mm(sp(m)?.kg) },
    { l: tx('Länge (mm)', 'Length (mm)'), f: (m) => mm(sp(m)?.l) },
    { l: tx('Breite (mm)', 'Width (mm)'), f: (m) => mm(sp(m)?.w) },
    { l: tx('Höhe (mm)', 'Height (mm)'), f: (m) => mm(sp(m)?.h) },
    { l: tx('Karosserie', 'Body'), f: (m) => list(sp(m)?.body, 2) },
    { l: tx('Antrieb', 'Layout'), f: (m) => list(sp(m)?.lay, 2) },
    { l: tx('Getriebe', 'Gearbox'), f: (m) => list(sp(m)?.tr, 2) },
    { l: tx('Typische Schwächen', 'Known weak spots'), f: (m) => (weakSpotsFor(m) ? tx(`${weakSpotsFor(m)!.points.length} Punkte im Profil`, `${weakSpotsFor(m)!.points.length} points in profile`) : '–') },
  ]
  // Zeilen, in denen alle Modelle denselben Wert haben, leiser darstellen; Unterschiede fallen so auf
  const same = (r: (typeof rows)[number]) => models.length > 1 && models.every((m) => r.f(m) === r.f(models[0]))
  return (
    <>
      {head}
      <section className="section">
        <div className="cmp-models" style={{ gridTemplateColumns: `repeat(${models.length + (models.length < 3 ? 1 : 0)}, minmax(0, 1fr))` }}>
          {models.map((m, i) => (
            <motion.div key={m.id} className="gcard cmp-model" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}>
              <button className="icon-btn cmp-x" aria-label={tx('Aus dem Vergleich nehmen', 'Remove from comparison')} onClick={() => setSettings({ compare: ids.filter((x) => x !== m.id) })}>
                <X size={15} />
              </button>
              <div className="mt-img">{data.pics[m.id]?.length ? <img src={modelThumb(m.id)} alt="" /> : <span>{m.mk}</span>}</div>
              <small>{m.mk}</small>
              <b>{m.n.startsWith(m.mk + ' ') ? m.n.slice(m.mk.length + 1) : m.md}</b>
              <a className="link" href={href('discover/models/' + m.id)}>
                {tx('Profil und Gesamtkosten', 'Profile and total cost')} <ArrowRight size={13} />
              </a>
            </motion.div>
          ))}
          {models.length < 3 && (
            <a className="gcard cmp-add" href={href('discover/search')}>
              <Plus size={20} /> {tx('Modell hinzufügen', 'Add a model')}
            </a>
          )}
        </div>
        <div className="cmp-scroll">
          <table className="cmp-table cmp-specs">
            <tbody>
              {rows.map((r) => (
                <tr key={r.l} className={same(r) ? 'cmp-same' : ''}>
                  <th scope="row">{r.l}</th>
                  {models.map((m) => (
                    <td key={m.id}>{r.f(m)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">{tx('Gleiche Werte sind blass, Unterschiede kräftig. Spannen gelten über alle Versionen und Baujahre eines Modells.', 'Equal values are faded, differences stand out. Ranges cover all versions and years of a model.')}</p>
      </section>
    </>
  )
}

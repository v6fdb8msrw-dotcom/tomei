// OWN: Übersicht und Garage (Liste nach Status + Fahrzeugdetail). Alle Fahrzeuge kommen aus dem gemeinsamen Speicher.
import { ArrowRight, Calculator, ExternalLink, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { lazy, Suspense, useState } from 'react'
import { MARKETS, sendToCalc } from '../../data.ts'
import { ROADS, roadImg, roadThumb } from '../../data/roads.ts'
import { useCarProfile } from '../../lib/useCar.ts'
import { suits } from '../../lib/carprofile.ts'
import { WorldHub } from '../../components/WorldHub.tsx'
import { VehicleExtras } from './VehicleExtras.tsx'
import { removeVehiclePhotos } from '../../lib/photos.ts'
import { AreaTabs, Embedded, EmptyState, EASE, NotFound, PageHead, StatusPill, VehicleVisual, fmtMoney, img, useTitle, vehicleTitle } from '../../components/ui.tsx'

const Simulator = lazy(() => import('./Simulator.tsx'))
const BuildStudio = lazy(() => import('./BuildStudio.tsx'))
const Maintenance = lazy(() => import('./Maintenance.tsx'))
const Passport = lazy(() => import('./Passport.tsx'))
const Journey = lazy(() => import('../discover/Discover.tsx').then((m) => ({ default: m.Journey })))

/** Roadtrips dieses Autos und Straßen, die zu ihm passen (flach, breit, Schotter) */
function CarTrips({ v }: { v: Vehicle }) {
  const { tx } = useT()
  const trips = useStore((s) => s.trips.filter((t) => t.vehicleId === v.id))
  const profile = useCarProfile(v)
  const fit = ROADS.filter((r) => suits(r.id, profile)).slice(0, 6)
  return (
    <section className="section narrow car-trips">
      <div className="row gap wrap">
        <a className="btn primary" href={href('drive/builder')}>
          {tx('Neuen Roadtrip planen', 'Plan a new road trip')} <ArrowRight size={15} />
        </a>
      </div>
      {trips.length > 0 && (
        <ul className="car-trip-list">
          {trips.map((t) => (
            <li key={t.id}>
              <a href={href('drive/builder/' + t.id)}>
                <b>{t.name || tx('Roadtrip', 'Road trip')}</b>
                <span className="muted small">
                  {t.waypoints
                    .map((w) => w.name)
                    .filter(Boolean)
                    .slice(0, 4)
                    .join(' → ')}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <h3>{tx('Straßen, die zu diesem Auto passen', 'Roads that suit this car')}</h3>
      <div className="pop-row">
        {fit.map((r) => (
          <a key={r.id} className="pop-card" href={href('drive/roads/' + r.id)}>
            <span className="pop-img">
              <img src={roadThumb(r.id)} alt="" loading="lazy" />
            </span>
            <small>{r.region}</small>
            <b>{r.name}</b>
          </a>
        ))}
      </div>
      {profile?.why.length ? <p className="muted small">{profile.why.map((w) => tx(w.de, w.en)).join(' · ')}</p> : null}
    </section>
  )
}
import { addBasicPlan } from '../../lib/basicplan.ts'
import { Workshops } from '../../components/Workshops.tsx'
import { CarQuick } from '../../components/CarQuick.tsx'
import { ShareLink } from '../../components/ShareLink.tsx'
import { encodeShare, vehicleForShare } from '../../lib/share.ts'
import { Details } from '../../components/QuickInput.tsx'
import { useT, type TKey } from '../../i18n/i18n.ts'
import { href, navigate } from '../../lib/router.ts'
import { addVehicle, removeVehicle, updateVehicle, useStore } from '../../store/store.ts'
import { VEHICLE_STATUS, type Vehicle, type VehicleStatus } from '../../store/schema.ts'

export function OwnHub() {
  const { t, tx } = useT()
  const n = useStore((s) => s.vehicles.length)
  const due = useStore((s) => s.maintenance.length)
  return (
    <WorldHub
      eyebrow="Own"
      title={
        <>
          {tx('Vom Traum ', 'From dream ')}
          <em>{tx('bis zum Fahrzeugbrief.', 'to logbook.')}</em>
        </>
      }
      sub={t('world.own.text')}
      image={img('fuji-lakes')}
      tools={[
        {
          to: 'own/garage',
          title: 'Garage',
          text: tx('Alle Autos an einem Ort, mit Status vom Traum über Import bis Verkauf.', 'All cars in one place, with status from dream through import to sale.'),
          img: img('cars/r34'),
          meta: n ? tx(`${n} Fahrzeuge`, `${n} vehicles`) : tx('Noch leer', 'Still empty'),
        },
        {
          to: 'own/simulator',
          title: tx('Ownership-Simulator', 'Ownership simulator'),
          text: tx('Was ein Auto über die Jahre wirklich kostet: Sprit, Versicherung, Steuer, Wartung und Wertänderung.', 'What a car really costs over the years: fuel, insurance, tax, maintenance and change in value.'),
          img: img('cars/fd'),
          meta: tx('Nur deine Zahlen', 'Only your numbers'),
        },
        {
          to: 'own/build',
          title: 'Build Studio',
          text: tx('Umbauten planen, Budget im Blick, Werkstätten zum Einbau.', 'Plan modifications, keep the budget in view, workshops to fit them.'),
          img: img('parts-wheel'),
          meta: tx('Plan → Einbau', 'Plan → installed'),
        },
        {
          to: 'own/parts',
          title: tx('Werkstätten', 'Workshops'),
          text: tx('Betriebe in deiner Nähe, passend zu Marke und Alter deines Autos.', 'Workshops near you, matching your car’s make and age.'),
          img: img('parts-show'),
          meta: tx('Nach Standort', 'By location'),
        },
        {
          to: 'own/maintenance',
          title: tx('Wartungsplaner', 'Maintenance planner'),
          text: tx('Intervalle nach Zeit und Kilometern, Fälligkeiten, Kalender-Export.', 'Intervals by time and distance, due dates, calendar export.'),
          img: img('parts-engine'),
          meta: due ? tx(`${due} Einträge`, `${due} entries`) : tx('Mit .ics-Export', 'With .ics export'),
        },
        {
          to: 'own/passport',
          title: 'Automotive Passport',
          text: tx('Die Geschichte deines Autos auf einer Zeitleiste. Druckbar und exportierbar.', 'Your car’s story on one timeline. Printable and exportable.'),
          img: roadImg('hakone'),
          meta: tx('Kauf · Import · Wartung · Fahrten', 'Purchase · import · service · drives'),
        },
      ]}
    />
  )
}

export { VehicleVisual }

const STATUS_HINT: Record<VehicleStatus, { de: string; en: string }> = {
  dream: { de: 'Irgendwann einmal', en: 'Someday' },
  watchlist: { de: 'Konkrete Inserate', en: 'Specific listings' },
  planned: {
    de: 'Durchgerechnet, Kauf geplant',
    en: 'Calculated, purchase planned',
  },
  import: { de: 'Gekauft, unterwegs', en: 'Bought, on its way' },
  owned: { de: 'In deiner Garage', en: 'In your garage' },
  sold: { de: 'Weitergegeben', en: 'Passed on' },
}

function AddVehicle({ onDone }: { onDone?: (v: Vehicle) => void }) {
  const { tx, L } = useT()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<VehicleStatus>('owned')
  return (
    <div className="add-quick">
      <div className="seg">
        <button type="button" className={status === 'owned' ? 'on' : ''} onClick={() => setStatus('owned')}>
          {tx('Gehört mir', 'I own it')}
        </button>
        <button type="button" className={status === 'dream' ? 'on' : ''} onClick={() => setStatus('dream')}>
          {tx('Traumauto', 'Dream car')}
        </button>
      </div>
      <CarQuick
        value={q}
        onValue={setQ}
        button={tx('In die Garage', 'Add')}
        examples={[tx('Porsche 911 (964) 1990 140.000 km', 'Porsche 911 (964) 1990 140,000 km'), 'BMW M3 2003', 'Mazda MX-5 1994']}
        onCar={(c) => {
          const v = addVehicle({
            make: c.make,
            model: c.model,
            year: c.year,
            market: c.market,
            modelId: c.modelId,
            mileageKm: c.mileageKm,
            price: c.price,
            status: c.status ?? status,
            source: 'manual',
          })
          // Eigenes Auto: Wartungsplan entsteht gleich mit
          if (v.status === 'owned') addBasicPlan(v, L)
          setQ('')
          onDone?.(v)
        }}
      />
    </div>
  )
}

export function Garage({ vehicleId, tab }: { vehicleId?: string; tab?: string }) {
  if (vehicleId) return <VehiclePage id={vehicleId} tab={tab ?? 'overview'} />
  return <GarageList />
}

function GarageList() {
  const { t, tx, L, locale } = useT()
  const vehicles = useStore((s) => s.vehicles)
  const [filter, setFilter] = useState<VehicleStatus | 'all'>('all')
  const list = vehicles.filter((v) => filter === 'all' || v.status === filter)
  const counts = Object.fromEntries(VEHICLE_STATUS.map((s) => [s, vehicles.filter((v) => v.status === s).length])) as Record<VehicleStatus, number>
  return (
    <>
      <PageHead
        compact
        eyebrow="Own · Garage"
        title={
          <>
            {tx('Deine Garage. ', 'Your garage. ')}
            <em>{tx('Jeder Status.', 'Every status.')}</em>
          </>
        }
        sub={tx(
          'Vom Traumauto bis zum Verkauf. Was du hier anlegst, kennen Importrechner, Roadtrip-Builder, Simulator, Wartung und Passport.',
          'From dream car to sale. What you add here is known to the import calculator, road trip builder, simulator, maintenance and passport.',
        )}
      >
        <AddVehicle onDone={(v) => navigate('own/garage/' + v.id)} />
        <p className="garage-more">
          <a href={href('own/compare')}>{tx('Kosten vergleichen', 'Compare costs')}</a>
          <a href={href('own/parts')}>{tx('Werkstätten finden', 'Find workshops')}</a>
          <a href={href('data')}>{tx('Daten sichern', 'Back up data')}</a>
        </p>
      </PageHead>

      <section className="section">
        <div className="pipeline">
          {VEHICLE_STATUS.map((s) => (
            <button key={s} className={'pipe' + (filter === s ? ' on' : '')} onClick={() => setFilter(filter === s ? 'all' : s)} aria-pressed={filter === s}>
              <b className="mono">{counts[s]}</b>
              <span>{t(('status.' + s) as TKey)}</span>
              <small>{L(STATUS_HINT[s])}</small>
            </button>
          ))}
        </div>

        {vehicles.length === 0 ? (
          <EmptyState
            title={t('empty.garage.title')}
            text={t('empty.garage.text')}
            image={img('cars/fd')}
            actions={[
              {
                to: '',
                label: tx('Traumauto auf der Startseite', 'Dream car on the home page'),
                primary: true,
              },
              {
                to: 'discover/search',
                label: tx('Fahrzeugsuche', 'Vehicle search'),
              },
              {
                to: 'discover/calculator',
                label: tx('Importrechner', 'Import calculator'),
              },
            ]}
          />
        ) : list.length === 0 ? (
          <p className="muted">{tx('Kein Fahrzeug mit diesem Status.', 'No vehicle with this status.')}</p>
        ) : (
          <div className="garage">
            {list.map((v, k) => (
              <motion.a
                key={v.id}
                href={href('own/garage/' + v.id)}
                className="veh"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: Math.min(k, 8) * 0.04,
                  ease: EASE,
                }}
              >
                <div className="veh-img" data-vt={'veh-' + v.id}>
                  <VehicleVisual v={v} />
                </div>
                <div className="veh-body">
                  <StatusPill status={v.status} />
                  <h3>{vehicleTitle(v)}</h3>
                  <span className="muted small mono">
                    {v.landed ? `${fmtMoney(v.landed.amount, v.landed.cur, locale)} ${tx('bis vor die Tür', 'landed')}` : v.price ? fmtMoney(v.price.amount, v.price.cur, locale) : tx('noch kein Preis', 'no price yet')}
                  </span>
                </div>
              </motion.a>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

export const VEHICLE_TABS = ['overview', 'import', 'costs', 'build', 'service', 'passport', 'trips', 'shops'] as const

function VehiclePage({ id, tab }: { id: string; tab: string }) {
  const { t, tx, locale, d } = useT()
  const v = useStore((s) => s.vehicles.find((x) => x.id === id))
  const counts = useStore((s) => ({
    m: s.maintenance.filter((x) => x.vehicleId === id).length,
    p: s.passport.filter((x) => x.vehicleId === id).length,
    tr: s.trips.filter((x) => x.vehicleId === id).length,
  }))
  useTitle(v ? vehicleTitle(v) : undefined)
  if (!v) return <NotFound />
  const set = (patch: Partial<Vehicle>) => updateVehicle(v.id, patch)
  const num = (s: string) => {
    const n = parseInt(s.replace(/[^\d]/g, ''), 10)
    return Number.isFinite(n) ? n : undefined
  }
  return (
    <>
      <section className="veh-hero">
        <div className="veh-hero-img" data-vt={'veh-' + v.id}>
          <VehicleVisual v={v} big />
        </div>
        <div className="veh-hero-text">
          <a className="phead-back" href={href('own/garage')}>
            ← Garage
          </a>
          <StatusPill status={v.status} />
          <h1>{vehicleTitle(v)}</h1>
          {v.landed && (
            <p className="veh-landed">
              <b className="mono">{fmtMoney(v.landed.amount, v.landed.cur, locale)}</b> {tx('bis vor die Tür', 'landed')} (
              {v.landed.scenario === 'expected' ? 'Expected' : v.landed.scenario === 'best' ? 'Best Case' : v.landed.scenario === 'worst' ? 'Worst Case' : 'Custom'})
              {v.landed.range && (
                <span className="muted">
                  {' '}
                  · Spanne {fmtMoney(v.landed.range.best, v.landed.cur, locale)} bis {fmtMoney(v.landed.range.worst, v.landed.cur, locale)}
                </span>
              )}
              <small className="muted">{v.landed.basis}</small>
            </p>
          )}
        </div>
      </section>

      <AreaTabs
        label={tx('Bereiche dieses Autos', 'Sections of this car')}
        active={tab}
        items={[
          {
            id: 'overview',
            to: `own/garage/${v.id}`,
            label: tx('Überblick', 'Overview'),
          },
          {
            id: 'import',
            to: `own/garage/${v.id}/import`,
            label: tx(`Import${v.journey.length ? ' · ' + v.journey.length + '/9' : ''}`, `Import${v.journey.length ? ' · ' + v.journey.length + '/9' : ''}`),
          },
          {
            id: 'costs',
            to: `own/garage/${v.id}/costs`,
            label: tx('Kosten', 'Costs'),
          },
          {
            id: 'build',
            to: `own/garage/${v.id}/build`,
            label: tx(`Umbauten${v.mods.length ? ' · ' + v.mods.length : ''}`, `Mods${v.mods.length ? ' · ' + v.mods.length : ''}`),
          },
          {
            id: 'service',
            to: `own/garage/${v.id}/service`,
            label: tx(`Wartung${counts.m ? ' · ' + counts.m : ''}`, `Maintenance${counts.m ? ' · ' + counts.m : ''}`),
          },
          {
            id: 'passport',
            to: `own/garage/${v.id}/passport`,
            label: `Passport${counts.p ? ' · ' + counts.p : ''}`,
          },
          {
            id: 'trips',
            to: `own/garage/${v.id}/trips`,
            label: tx(`Roadtrips${counts.tr ? ' · ' + counts.tr : ''}`, `Road trips${counts.tr ? ' · ' + counts.tr : ''}`),
          },
          {
            id: 'shops',
            to: `own/garage/${v.id}/shops`,
            label: tx('Werkstätten', 'Workshops'),
          },
        ]}
      />

      {tab !== 'overview' && (
        <Embedded.Provider value>
          <Suspense fallback={<div className="page-loading" aria-busy="true" />}>
            <div className="veh-tab">
              {tab === 'import' && <Journey vehicleId={v.id} />}
              {tab === 'trips' && <CarTrips v={v} />}
              {tab === 'costs' && <Simulator vehicleId={v.id} />}
              {tab === 'build' && <BuildStudio vehicleId={v.id} />}
              {tab === 'service' && <Maintenance vehicleId={v.id} />}
              {tab === 'passport' && <Passport vehicleId={v.id} />}
              {tab === 'shops' && (
                <section className="section narrow">
                  <Workshops make={v.make} year={v.year} />
                </section>
              )}
            </div>
          </Suspense>
        </Embedded.Provider>
      )}

      {tab === 'overview' && (
        <>
          <section className="section narrow">
            <div className="veh-links">
              {v.price && v.price.amount > 0 && (
                <button
                  className="vl"
                  onClick={() =>
                    sendToCalc({
                      id: v.id,
                      title: [v.make, v.model, v.variant].filter(Boolean).join(' '),
                      url: v.url ?? '',
                      price: v.price!.amount,
                      cur: v.price!.cur,
                      market: v.market ?? 'jp',
                      added: v.createdAt,
                    })
                  }
                >
                  <Calculator size={18} />
                  <b>{tx('Durchrechnen', 'Calculate')}</b>
                  <span>{tx('Importrechner mit diesem Preis', 'Import calculator with this price')}</span>
                </button>
              )}
              <a className="vl" href={href('discover/journey/' + v.id)}>
                <b>Import-Journey</b>
                <span>
                  {v.journey.length} {tx('von 9 Schritten', 'of 9 steps')}
                </span>
              </a>
            </div>

            {v.modelId && (
              <p>
                <a className="link" href={href('discover/models/' + v.modelId)}>
                  {tx('Modellseite: Importregeln, Suche, Teile, Checkliste →', 'Model page: import rules, search, parts, checklist →')}
                </a>
              </p>
            )}
            <Details title={tx('Daten ändern: Baujahr, Status, Kilometer, Preis, Notizen', 'Edit details: year, status, mileage, price, notes')}>
              <div className="fields two">
                <label className="field">
                  <span className="f-label">{tx('Marke', 'Make')}</span>
                  <input className="input" value={v.make} onChange={(e) => set({ make: e.target.value.slice(0, 80) })} />
                </label>
                <label className="field">
                  <span className="f-label">{tx('Modell', 'Model')}</span>
                  <input className="input" value={v.model} onChange={(e) => set({ model: e.target.value.slice(0, 120) })} />
                </label>
                <label className="field">
                  <span className="f-label">{tx('Variante', 'Variant')}</span>
                  <input
                    className="input"
                    value={v.variant ?? ''}
                    onChange={(e) =>
                      set({
                        variant: e.target.value.slice(0, 120) || undefined,
                      })
                    }
                    placeholder={tx('z. B. V-Spec II', 'e.g. V-Spec II')}
                  />
                </label>
                <label className="field">
                  <span className="f-label">{tx('Fahrgestell / Code', 'Chassis / code')}</span>
                  <input className="input" value={v.chassis ?? ''} onChange={(e) => set({ chassis: e.target.value.slice(0, 60) || undefined })} placeholder={tx('z. B. BNR34', 'e.g. BNR34')} />
                </label>
                <label className="field">
                  <span className="f-label">{tx('Baujahr', 'Year')}</span>
                  <input className="input" inputMode="numeric" value={v.year ?? ''} onChange={(e) => set({ year: num(e.target.value.slice(0, 4)) })} />
                </label>
                <label className="field">
                  <span className="f-label">{tx('Status', 'Status')}</span>
                  <select className="input" value={v.status} onChange={(e) => set({ status: e.target.value as VehicleStatus })}>
                    {VEHICLE_STATUS.map((s) => (
                      <option key={s} value={s}>
                        {t(('status.' + s) as TKey)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="f-label">{tx('Markt', 'Market')}</span>
                  <select className="input" value={v.market ?? ''} onChange={(e) => set({ market: e.target.value || undefined })}>
                    <option value="">–</option>
                    {MARKETS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {d(m.country)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="f-label">{tx('Preis im Inserat', 'Listing price')}</span>
                  <span className="input">
                    <input
                      inputMode="numeric"
                      value={v.price?.amount ?? ''}
                      onChange={(e) =>
                        set({
                          price:
                            num(e.target.value) !== undefined
                              ? {
                                  amount: num(e.target.value)!,
                                  cur: v.price?.cur ?? MARKETS.find((m) => m.id === v.market)?.cur ?? 'JPY',
                                }
                              : undefined,
                        })
                      }
                    />
                    <select className="adorn-select" value={v.price?.cur ?? MARKETS.find((m) => m.id === v.market)?.cur ?? 'JPY'} onChange={(e) => v.price && set({ price: { ...v.price, cur: e.target.value } })} aria-label={tx('Währung', 'Currency')}>
                      {['JPY', 'EUR', 'USD', 'GBP', 'CAD', 'AUD', 'KRW', 'THB', 'MYR', 'SGD', 'HKD', 'AED'].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </span>
                </label>
                <label className="field">
                  <span className="f-label">{tx('Kilometerstand', 'Mileage (km)')}</span>
                  <input className="input" inputMode="numeric" value={v.mileageKm ?? ''} onChange={(e) => set({ mileageKm: num(e.target.value) })} />
                </label>
                <label className="field">
                  <span className="f-label">{tx('Link zum Inserat', 'Listing link')}</span>
                  <span className="input">
                    <input
                      value={v.url ?? ''}
                      placeholder="https://…"
                      onChange={(e) =>
                        set({
                          url: /^https:\/\/\S+$/.test(e.target.value.trim()) ? e.target.value.trim() : e.target.value.trim() === '' ? undefined : v.url,
                        })
                      }
                    />
                    {v.url && (
                      <a className="adorn" href={v.url} target="_blank" rel="noopener noreferrer" aria-label={tx('Inserat öffnen', 'Open listing')}>
                        <ExternalLink size={15} />
                      </a>
                    )}
                  </span>
                </label>
              </div>
              <label className="field">
                <span className="f-label">{tx('Notizen', 'Notes')}</span>
                <textarea className="input" rows={4} value={v.notes ?? ''} onChange={(e) => set({ notes: e.target.value.slice(0, 4000) || undefined })} />
              </label>
              <p className="muted small">{tx('Nur https-Links werden gespeichert. Änderungen speichern sich sofort auf diesem Gerät.', 'Only https links are saved. Changes are saved instantly on this device.')}</p>
            </Details>

            <VehicleExtras v={v} />

            <ShareLink
              title={vehicleTitle(v)}
              make={async () => ({
                code: await encodeShare({ t: 'v', v: vehicleForShare(v) }),
              })}
              hint={tx('Schickt Modell, Baujahr, Laufleistung und Umbauten. Preise, Notizen und Fotos bleiben auf deinem Gerät.', 'Sends model, year, mileage and modifications. Prices, notes and photos stay on your device.')}
            />

            <div className="row gap wrap">
              <a className="btn" href={href('own/garage')}>
                <ArrowRight size={15} style={{ transform: 'rotate(180deg)' }} /> {tx('Zur Garage', 'Back to garage')}
              </a>
              <button
                className="btn danger"
                onClick={() => {
                  if (confirm(tx(`„${vehicleTitle(v)}“ mit Wartung und Passport-Einträgen löschen? Das lässt sich nicht rückgängig machen.`, `Delete “${vehicleTitle(v)}” with its maintenance and passport entries? This cannot be undone.`))) {
                    removeVehicle(v.id)
                    void removeVehiclePhotos(v.id)
                    navigate('own/garage')
                  }
                }}
              >
                <Trash2 size={15} /> {tx('Fahrzeug löschen', 'Delete vehicle')}
              </button>
            </div>
          </section>
        </>
      )}
    </>
  )
}

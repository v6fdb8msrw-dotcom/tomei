// Startseite, bewusst kurz: 1 Suche mit Schnelleinstiegen · 2 die vier Bereiche · 3 Dein Auto als roter Faden
// durch alle Bereiche (ohne Garage: beliebte Modelle).
import { ArrowRight, Search } from 'lucide-react'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react'
import { CLASSICS } from '../classics.ts'
import { BRAND } from '../config/brand.ts'
import { ROADS, roadImg } from '../data/roads.ts'
import { EASE, StatusPill, VehicleVisual, fmtMoney, img, vehicleTitle } from '../components/ui.tsx'
import { useT, type TKey } from '../i18n/i18n.ts'
import { href, navigate } from '../lib/router.ts'
import { useStore } from '../store/store.ts'
import { loadCatalogue, modelThumb, suggest, type CarModel } from '../components/ModelFinder.tsx'
import { DIR_COUNTRY } from '../data/directory.ts'

// Weltweit: Straßen und Autos aus Europa, Amerika, Asien und Ozeanien
const SLIDES = [
  { src: roadImg('stelvio'), caption: 'Stilfser Joch, Italien' },
  { src: img('cars/mustang'), caption: 'Ford Mustang Fastback, USA' },
  { src: roadImg('bigsur'), caption: 'Big Sur, Kalifornien' },
  { src: img('fuji-lakes'), caption: 'Nissan Skyline GT-R am Fuji, Japan' },
  { src: roadImg('trollstigen'), caption: 'Trollstigen, Norwegen' },
  { src: img('cars/esprit'), caption: 'Lotus Esprit Turbo, England' },
]

/* 1 ------------------------------------------------------------------ Hero */
function Hero() {
  const { t } = useT()
  const [i, setI] = useState(0)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<CarModel[]>([])
  const [openSug, setOpenSug] = useState(false)
  const sugg = useMemo(() => suggest(cat, q, 6), [cat, q])
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 40, damping: 18 })
  const sy = useSpring(my, { stiffness: 40, damping: 18 })
  const ix = useTransform(sx, (v) => v * -14)
  const iy = useTransform(sy, (v) => v * -10)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tm = setInterval(() => setI((x) => (x + 1) % SLIDES.length), 6500)
    return () => clearInterval(tm)
  }, [])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (sugg[0] && q.trim()) return navigate('discover/models/' + sugg[0].id)
    navigate('discover/search' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''))
  }
  const move = (e: MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  return (
    <section className="hx">
      <div className="hx-text">
        <motion.p className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.7 }}>
          {BRAND.name} · {t('home.hero.eyebrow')}
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.9, ease: EASE }}>
          {t('home.hero.title1')}
          <br />
          <em>{t('home.hero.title2')}</em>
        </motion.h1>
        <motion.p className="hx-sub" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.8 }}>
          {t('home.hero.sub')}
        </motion.p>
        <motion.form className="hx-search mf-host" onSubmit={submit} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8, ease: EASE }}>
          <Search size={19} />
          <input
            value={q}
            onChange={(e) => (setQ(e.target.value), setOpenSug(true))}
            onFocus={() => (loadCatalogue().then(setCat), setOpenSug(true))}
            onBlur={() => setTimeout(() => setOpenSug(false), 150)}
            placeholder={t('home.hero.search')}
            aria-label={t('home.hero.search')}
            autoComplete="off"
          />
          {openSug && sugg.length > 0 && (
            <ul className="mf-suggest" role="listbox">
              {sugg.map((m) => (
                <li key={m.id} role="option" aria-selected={false} onMouseDown={(e) => (e.preventDefault(), setOpenSug(false), navigate('discover/models/' + m.id))}>
                  <span className="mf-flag">{DIR_COUNTRY[m.cc]?.flag ?? '🌍'}</span>
                  <b>{m.n}</b>
                  <small>{m.y0 ?? ''}</small>
                </li>
              ))}
            </ul>
          )}
          <button className="btn primary" type="submit">
            {t('home.hero.go')}
          </button>
        </motion.form>
        <QuickChips />
      </div>
      <motion.div className="hx-stage" onMouseMove={move} initial={{ opacity: 0, y: 30, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.3, duration: 1.1, ease: EASE }}>
        <motion.div className="hx-media" style={{ x: ix, y: iy }}>
          <AnimatePresence>
            <motion.img
              key={SLIDES[i].src}
              src={SLIDES[i].src}
              alt={SLIDES[i].caption}
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1.03 }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 1.3 }, scale: { duration: 9, ease: 'linear' } }}
            />
          </AnimatePresence>
        </motion.div>
        <div className="hx-cap">
          <div className="hx-dots">
            {SLIDES.map((s, k) => (
              <button key={s.src} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={s.caption} />
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.span key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4 }}>
              {SLIDES[i].caption}
            </motion.span>
          </AnimatePresence>
        </div>
      </motion.div>
    </section>
  )
}

// Schnelleinstiege wie bei großen Portalen: ein Tipp, und die Suche ist schon gefiltert
function QuickChips() {
  const { tx } = useT()
  const chips: [string, string][] = [
    [tx('JDM-Sportwagen', 'JDM sports cars'), 'cc=jp&cl=sports'],
    [tx('Oldtimer ab 30 Jahre', 'Classics 30+'), 'old=1&foto=1'],
    [tx('Cabrio & Roadster', 'Convertibles'), 'body=cab&foto=1'],
    [tx('Mittelmotor', 'Mid-engine'), 'drv=mid'],
    [tx('Leichtbau bis 1.100 kg', 'Lightweights'), 'kg=1100&foto=1'],
    [tx('Kombis', 'Estates'), 'body=estate&foto=1'],
  ]
  return (
    <motion.div className="hx-chips" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.7, ease: EASE }}>
      {chips.map(([l, q]) => (
        <a key={q} className="hx-chip" href={href('discover/search?' + q)}>
          {l}
        </a>
      ))}
    </motion.div>
  )
}

/* 2 ------------------------------------------------------------------ Vier Bereiche */
function Areas() {
  const { t, tx, locale } = useT()
  const cars = useStore((s) => s.vehicles.length)
  const areas = [
    { id: 'discover', img: img('cars/fd'), stat: tx('1.127 Modelle', '1,127 models') },
    { id: 'import', img: img('import-port'), stat: tx('Kosten in 30 Sekunden', 'Costs in 30 seconds') },
    { id: 'drive', img: roadImg('stelvio'), stat: tx(`${ROADS.length} Straßen`, `${ROADS.length} roads`) },
    { id: 'own', img: img('fuji-lakes'), stat: cars ? tx(`${cars.toLocaleString(locale)} ${cars === 1 ? 'Auto' : 'Autos'} in deiner Garage`, `${cars} ${cars === 1 ? 'car' : 'cars'} in your garage`) : tx('Deine Garage', 'Your garage') },
  ] as const
  return (
    <section className="section home-areas">
      <div className="areas">
        {areas.map((w, k) => (
          <motion.a key={w.id} href={href(w.id)} className="area-tile" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.7, delay: k * 0.07, ease: EASE }}>
            <img src={w.img} alt="" loading="lazy" />
            <span className="area-tile-shade" />
            <span className="area-tile-text">
              <small>{w.stat}</small>
              <b>{t(`world.${w.id}.title` as TKey)}</b>
              <span>{t(`world.${w.id}.lead` as TKey)}</span>
            </span>
            <ArrowRight className="area-tile-go" size={20} />
          </motion.a>
        ))}
      </div>
    </section>
  )
}

/* 3 ------------------------------------------------------------------ Dein Auto: der Faden durch alle Bereiche */
function YourCar() {
  const { tx, locale } = useT()
  const v = useStore((s) => [...s.vehicles].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))[0])
  const due = useStore((s) => (v ? s.maintenance.filter((m) => m.vehicleId === v.id && m.dueDate && m.dueDate <= new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)).length : 0))
  if (!v) return <Popular />
  const steps = [
    { to: v.modelId ? 'discover/models/' + v.modelId : 'discover', area: 'Discover', label: tx('Modell, Fotos, Angebote', 'Model, photos, listings') },
    {
      to: 'import/journey/' + v.id,
      area: 'Import',
      label: v.landed ? tx(`${fmtMoney(v.landed.amount, v.landed.cur, locale)} bis vor die Tür`, `${fmtMoney(v.landed.amount, v.landed.cur, locale)} landed`) : tx('Kosten und Schritte', 'Costs and steps'),
    },
    { to: 'drive/builder', area: 'Drive', label: tx('Roadtrip mit diesem Auto', 'Road trip with this car') },
    { to: `own/garage/${v.id}/service`, area: 'Own', label: due ? tx(`${due} Wartung fällig`, `${due} service due`) : tx('Kosten, Wartung, Passport', 'Costs, service, passport') },
  ]
  return (
    <section className="section narrow">
      <div className="your-car gcard">
        <a className="your-car-img" href={href('own/garage/' + v.id)} data-vt={'veh-' + v.id}>
          <VehicleVisual v={v} />
        </a>
        <div className="your-car-body">
          <p className="eyebrow">{tx('Dein Auto', 'Your car')}</p>
          <h2>
            <a href={href('own/garage/' + v.id)}>{vehicleTitle(v)}</a>
          </h2>
          <StatusPill status={v.status} />
          <div className="your-car-steps">
            {steps.map((x) => (
              <a key={x.area} href={href(x.to)}>
                <small>{x.area}</small>
                <span>{x.label}</span>
                <ArrowRight size={15} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* 3b ----------------------------------------------------------------- Ohne Garage: beliebte Modelle */
function Popular() {
  const { tx } = useT()
  const list = CLASSICS.slice(0, 10)
  return (
    <section className="section">
      <div className="pop-head">
        <h2>{tx('Beliebt bei Sammlern', 'Collector favourites')}</h2>
        <a className="link" href={href('discover')}>
          {tx('Alle Modelle', 'All models')} <ArrowRight size={14} />
        </a>
      </div>
      <div className="pop-row">
        {list.map((c) => (
          <a key={c.id} className="pop-card" href={href('discover/models/c-' + c.id)}>
            <span className="pop-img" data-vt={'model-c-' + c.id}>
              <img src={modelThumb('c-' + c.id)} alt="" loading="lazy" />
            </span>
            <small>
              {c.chassis} · {c.from}
            </small>
            <b>{c.name}</b>
          </a>
        ))}
      </div>
    </section>
  )
}

export function Home() {
  return (
    <div className="home">
      <Hero />
      <Areas />
      <YourCar />
    </div>
  )
}

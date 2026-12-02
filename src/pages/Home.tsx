// Startseite, bewusst knapp: 1 Suche · 2 alle Funktionen als Bildreihe · 3 Straßen zum Wischen · 4 Abschluss
import { ArrowLeft, ArrowRight, Search } from 'lucide-react'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { BRAND } from '../config/brand.ts'
import { countryById } from '../data/countries.ts'
import { ROADS, ROAD_KINDS, roadImg, roadThumb } from '../data/roads.ts'
import { EASE, Reveal, img } from '../components/ui.tsx'
import { useT } from '../i18n/i18n.ts'
import { href, navigate } from '../lib/router.ts'
import { loadCatalogue, suggest, type CarModel } from '../components/ModelFinder.tsx'
import { DIR_COUNTRY } from '../data/directory.ts'
import { FeatureRail } from '../components/FeatureRail.tsx'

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
            <motion.img key={SLIDES[i].src} src={SLIDES[i].src} alt={SLIDES[i].caption} initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1.03 }} exit={{ opacity: 0 }} transition={{ opacity: { duration: 1.3 }, scale: { duration: 9, ease: 'linear' } }} />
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

/* 6 ------------------------------------------------------------------ Roads (horizontal, filmisch) */
function Roads() {
  const { t, tx, L, d } = useT()
  const track = useRef<HTMLDivElement>(null)
  // normales Wischen nach links und rechts; beim Scrollen nach unten bewegt sich nichts seitwärts
  const go = (dir: number) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: 'smooth' })
  const list = ROADS.slice(0, 12)
  return (
    <section className="hroads">
      <div className="hroads-sticky">
        <div className="hroads-head">
          <div>
            <p className="eyebrow">{t('home.roads.eyebrow')}</p>
            <h2>{t('home.roads.title')}</h2>
          </div>
          <div className="hroads-tools">
            <button className="icon-btn" onClick={() => go(-1)} aria-label={tx('Zurück', 'Back')}>
              <ArrowLeft size={18} />
            </button>
            <button className="icon-btn" onClick={() => go(1)} aria-label={tx('Weiter', 'Next')}>
              <ArrowRight size={18} />
            </button>
            <a className="btn light" href={href('drive')}>
              {tx(`Alle ${ROADS.length}`, `All ${ROADS.length}`)} <ArrowRight size={16} />
            </a>
          </div>
        </div>
        <div className="hroads-track" ref={track}>
          {list.map((r) => {
            const c = countryById(r.country)
            return (
              <a key={r.id} className="hroad" href={href('drive/roads/' + r.id)}>
                <div className="hroad-img" data-vt={'road-' + r.id}>
                  <img src={roadThumb(r.id)} alt={r.name} loading="lazy" />
                </div>
                <div className="hroad-body">
                  <span>
                    {c?.flag} {c ? L(c.name) : ''} · {L(ROAD_KINDS[r.kind])}
                  </span>
                  <h3>{d(r.name)}</h3>
                  <span className="mono">
                    {r.lengthKm ? `${r.lengthKm.toLocaleString('de-DE')} km` : ''}
                    {r.lengthKm && r.highestM ? ' · ' : ''}
                    {r.highestM ? `${r.highestM.toLocaleString('de-DE')} m` : ''}
                  </span>
                </div>
              </a>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* 9 ------------------------------------------------------------------ Abschluss */
function Closing() {
  const { t } = useT()
  return (
    <section className="hend">
      <div className="hend-img">
        <img src={roadImg('sunroad')} alt="Going-to-the-Sun Road" loading="lazy" />
      </div>
      <div className="hend-text">
        <Reveal>
          <p className="eyebrow">{BRAND.claim}</p>
          <h2>{t('home.end.title')}</h2>
          <div className="row gap wrap center">
            <a className="btn primary" href={href('discover')}>
              Discover <ArrowRight size={16} />
            </a>
            <a className="btn light" href={href('drive')}>
              Drive
            </a>
            <a className="btn light" href={href('own')}>
              Own
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export function Home() {
  return (
    <div className="home">
      <Hero />
      <FeatureRail />
      <Roads />
      <Closing />
    </div>
  )
}

import { Compass, Car, Globe2, House, Languages, Search, Ship, Warehouse } from 'lucide-react'
import { MotionConfig, motion, useScroll, useSpring } from 'motion/react'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BRAND } from './config/brand.ts'
import { useHtmlLang, useT } from './i18n/i18n.ts'
import { href, useAnchor, useRoute } from './lib/router.ts'
import { useStore } from './store/store.ts'
import { ErrorBoundary, NotFound } from './components/ui.tsx'
import { Home } from './pages/Home.tsx'
import { IntroGate } from './components/Intro.tsx'
import { CommandPalette, showPalette } from './components/CommandPalette.tsx'
import { BackupNudge } from './components/BackupNudge.tsx'

// Alles außer der Startseite erst bei Bedarf laden (kleineres Hauptbündel)
const named = <K extends string>(load: () => Promise<Record<K, unknown>>, key: K) =>
  lazy(() =>
    load().then((m) => ({
      default: m[key] as React.ComponentType<Record<string, unknown>>,
    })),
  )
const drive = () => import('./pages/drive/Drive.tsx')
const own = () => import('./pages/own/Own.tsx')
const areas = () => import('./pages/Areas.tsx')
const Markets = named(() => import('./pages/Markets.tsx'), 'Markets')
const DataPage = named(() => import('./pages/DataPage.tsx'), 'DataPage')
const Licenses = named(() => import('./pages/Licenses.tsx'), 'Licenses')
const Legal = named(() => import('./pages/Legal.tsx'), 'Legal')
const SharePage = named(() => import('./pages/SharePage.tsx'), 'SharePage')
const PartsPage = named(() => import('./pages/Parts.tsx'), 'PartsPage')
const modelPage = () => import('./pages/discover/ModelPage.tsx')
const ModelPage = named(modelPage, 'ModelPage')
const ComparePage = named(() => import('./pages/discover/Compare.tsx'), 'ComparePage')
const MatchPage = named(() => import('./pages/discover/Match.tsx'), 'MatchPage')
const ImportArea = named(areas, 'ImportArea')
const DriveArea = named(areas, 'DriveArea')
const RoadDetail = named(drive, 'RoadDetail')
const Garage = named(own, 'Garage')
const Simulator = lazy(() => import('./pages/own/Simulator.tsx'))

// Detailseiten in einer ruhigen Minute vorladen, damit das Bild beim Öffnen ohne Pause weiterwächst
if (typeof window !== 'undefined')
  setTimeout(() => {
    for (const load of [modelPage, drive, own, areas]) load().catch(() => {})
  }, 2500)

/** Vier Bereiche, keine zweite Menüleiste: Unterseiten sind Reiter oder Schritte innerhalb des Bereichs */
const WORLDS = ['discover', 'import', 'drive', 'own'] as const
type World = (typeof WORLDS)[number]

function Page({ path, query }: { path: string[]; query: URLSearchParams }): ReactNode {
  const [w, sub, id, x] = path
  if (!w) return <Home />
  if (w === 'data' && !sub) return <DataPage />
  if (w === 'licenses' && !sub) return <Licenses />
  if (w === 'share' && (sub || query.get('c'))) return <SharePage code={sub ?? query.get('c')!} />
  if ((w === 'privacy' || w === 'imprint') && !sub) return <Legal kind={w} />
  if (w === 'discover') {
    if (!sub) return <Markets query={query} />
    if (sub === 'models' && id) return <ModelPage id={id} />
    if (sub === 'compare') return <ComparePage />
    if (sub === 'match') return <MatchPage />
  }
  if (w === 'import') return <ImportArea step={sub} id={id} />
  if (w === 'drive') {
    if (sub === 'roads' && id) return <RoadDetail id={id} />
    return <DriveArea tab={sub} id={id} />
  }
  if (w === 'own') {
    if (!sub) return <Garage />
    if (sub === 'garage' && id) return <Garage vehicleId={id} tab={x} />
    if (sub === 'compare') return <Simulator />
    if (sub === 'parts') return <PartsPage />
  }
  return <NotFound />
}

export default function App() {
  useHtmlLang()
  const route = useRoute()
  const { t, lang, setLang } = useT()
  const count = useStore((s) => s.vehicles.length)
  const world = ((WORLDS as readonly string[]).includes(route.path[0]) ? route.path[0] : null) as World | null
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })
  useAnchor(route.path[0] === 'import' && route.path[1] === 'request' ? 'anfrage' : undefined)

  useEffect(() => {
    const names: Record<string, string> = {
      discover: 'Discover',
      import: 'Import',
      drive: 'Drive',
      own: 'Own',
      data: t('nav.data'),
      privacy: lang === 'en' ? 'Privacy' : 'Datenschutz',
      imprint: lang === 'en' ? 'Imprint' : 'Impressum',
      licenses: lang === 'en' ? 'Licences' : 'Lizenzen',
      share: lang === 'en' ? 'Shared' : 'Geteilt',
    }
    if (['models', 'roads', 'atlas', 'garage'].includes(route.path[1]) && route.path[2]) return // Detailseite setzt ihren Titel selbst
    document.title = route.path[0] ? `${names[route.path[0]] ?? '404'} · ${BRAND.name}` : `${BRAND.name} · ${BRAND.claim}`
  }, [route.path, t, lang])

  const top = [
    { id: 'discover', label: t('nav.discover'), icon: Compass },
    { id: 'import', label: t('nav.import'), icon: Ship },
    { id: 'drive', label: t('nav.drive'), icon: Globe2 },
    { id: 'own', label: t('nav.own'), icon: Car },
  ]

  return (
    <MotionConfig reducedMotion="user">
      <IntroGate />
      <CommandPalette />
      <BackupNudge />
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById('main')?.focus())}>
        {lang === 'en' ? 'Skip to content' : 'Zum Inhalt'}
      </a>
      <header className="nav">
        <a className="brand" href={href('')} aria-label={BRAND.name + ' Start'}>
          {BRAND.name}
          <i />
        </a>
        <nav className="tabs" aria-label="Welten">
          {top.map((x) => (
            <a key={x.id} href={href(x.id)} className={world === x.id ? 'on' : ''} aria-current={world === x.id ? 'page' : undefined}>
              {world === x.id && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              <span>{x.label}</span>
            </a>
          ))}
        </nav>
        <div className="nav-tools">
          <button className="nav-search" onClick={showPalette} aria-label={lang === 'en' ? 'Search (⌘K)' : 'Suchen (⌘K)'} title={lang === 'en' ? 'Search (⌘K)' : 'Suchen (⌘K)'}>
            <Search size={16} />
            <span>{lang === 'en' ? 'Search' : 'Suchen'}</span>
            <kbd>⌘K</kbd>
          </button>
          <button className="nav-lang" onClick={() => setLang(lang === 'de' ? 'en' : 'de')} title={t('nav.lang')} aria-label={t('nav.lang')}>
            <Languages size={16} /> {lang === 'de' ? 'EN' : 'DE'}
          </button>
          <a className="nav-garage" href={href('own/garage')} title={t('nav.garage')}>
            <Warehouse size={17} />
            <span>{t('nav.garage')}</span>
            {count > 0 && <b>{count}</b>}
          </a>
        </div>
        <motion.div className="progress" style={{ scaleX: progress }} />
      </header>

      <main id="main" tabIndex={-1} className={'page w-' + (world ?? (route.path[0] ? 'other' : 'home'))}>
        <ErrorBoundary resetKey={route.raw}>
          <Suspense fallback={<div className="page-loading" aria-busy="true" />}>
            <Page path={route.path} query={route.query} />
          </Suspense>
        </ErrorBoundary>
      </main>

      <footer className="footer">
        <div className="footer-top">
          <a className="brand" href={href('')}>
            {BRAND.name}
            <i />
          </a>
          <p className="muted small">{BRAND.meaning[lang]}</p>
        </div>
        <div className="footer-cols">
          <nav>
            <b>Discover</b>
            <a href={href('discover')}>{lang === 'en' ? 'Vehicle search' : 'Fahrzeugsuche'}</a>
            <a href={href('discover/match')}>{lang === 'en' ? 'Car matcher' : 'Autofinder'}</a>
            <a href={href('discover/compare')}>{lang === 'en' ? 'Compare' : 'Vergleich'}</a>
          </nav>
          <nav>
            <b>Import</b>
            <a href={href('import')}>{lang === 'en' ? 'Costs' : 'Kosten'}</a>
            <a href={href('import/rules')}>{lang === 'en' ? 'Rules' : 'Regeln'}</a>
            <a href={href('import/help')}>{lang === 'en' ? 'Partners & auctions' : 'Partner & Auktionen'}</a>
            <a href={href('import/journey')}>{lang === 'en' ? 'Checklist' : 'Checkliste'}</a>
          </nav>
          <nav>
            <b>Drive</b>
            <a href={href('drive')}>{lang === 'en' ? 'Roads' : 'Straßen'}</a>
            <a href={href('drive/builder')}>{lang === 'en' ? 'Plan a trip' : 'Roadtrip planen'}</a>
            <a href={href('drive/events')}>Events</a>
            <a href={href('drive/atlas')}>{lang === 'en' ? 'Countries & rentals' : 'Länder & Mieten'}</a>
          </nav>
          <nav>
            <b>Own</b>
            <a href={href('own')}>Garage</a>
            <a href={href('own/compare')}>{lang === 'en' ? 'Compare costs' : 'Kosten vergleichen'}</a>
            <a href={href('own/parts')}>{lang === 'en' ? 'Workshops' : 'Werkstätten'}</a>
          </nav>
          <nav>
            <b>{BRAND.name}</b>
            <a href={href('data')}>{t('nav.data')}</a>
            <a href={href('privacy')}>{lang === 'en' ? 'Privacy' : 'Datenschutz'}</a>
            <a href={href('imprint')}>{lang === 'en' ? 'Imprint' : 'Impressum'}</a>
            <a href={href('licenses')}>{lang === 'en' ? 'Licences & sources' : 'Lizenzen & Quellen'}</a>
            <a href={BRAND.repo + '/issues/new'} target="_blank" rel="noopener noreferrer">
              {lang === 'en' ? 'Report a problem' : 'Fehler melden'}
            </a>
            <button className="link-btn" onClick={() => setLang(lang === 'de' ? 'en' : 'de')}>
              {t('nav.lang')}
            </button>
          </nav>
        </div>
        <p className="muted small">{t('footer.data')}</p>
        <p className="muted small">
          © {new Date().getFullYear()} {BRAND.name} · {t('footer.disclaimer')}
        </p>
      </footer>

      <nav className="bottom-tabs" aria-label="Navigation">
        <a href={href('')} className={!route.path[0] ? 'on' : ''}>
          <House size={20} />
          <span>{t('nav.home')}</span>
        </a>
        {top.map((x) => (
          <a key={x.id} href={href(x.id)} className={world === x.id ? 'on' : ''}>
            <x.icon size={20} />
            <span>{x.label}</span>
            {x.id === 'own' && count > 0 && <b className="bt-count">{count}</b>}
          </a>
        ))}
      </nav>
    </MotionConfig>
  )
}

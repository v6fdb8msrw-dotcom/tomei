import { Compass, Car, Globe2, House, Languages, Search, Warehouse } from 'lucide-react'
import { MotionConfig, motion, useScroll, useSpring } from 'motion/react'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BRAND } from './config/brand.ts'
import { useHtmlLang, useT } from './i18n/i18n.ts'
import { href, useAnchor, useRoute } from './lib/router.ts'
import { useStore } from './store/store.ts'
import { ErrorBoundary, NotFound, SubNav, type SubItem } from './components/ui.tsx'
import { Home } from './pages/Home.tsx'
import { IntroGate } from './components/Intro.tsx'
import { CommandPalette, showPalette } from './components/CommandPalette.tsx'
import { BackupNudge } from './components/BackupNudge.tsx'

// Alles außer der Startseite erst bei Bedarf laden (kleineres Hauptbündel)
const named = <K extends string>(load: () => Promise<Record<K, unknown>>, key: K) =>
  lazy(() => load().then((m) => ({ default: m[key] as React.ComponentType<Record<string, unknown>> })))
const discover = () => import('./pages/discover/Discover.tsx')
const drive = () => import('./pages/drive/Drive.tsx')
const own = () => import('./pages/own/Own.tsx')
const Import = named(() => import('./pages/Import.tsx'), 'Import')
const Markets = named(() => import('./pages/Markets.tsx'), 'Markets')
const Service = named(() => import('./pages/Service.tsx'), 'Service')
const Rent = named(() => import('./pages/Rent.tsx'), 'Rent')
const DataPage = named(() => import('./pages/DataPage.tsx'), 'DataPage')
const Licenses = named(() => import('./pages/Licenses.tsx'), 'Licenses')
const Legal = named(() => import('./pages/Legal.tsx'), 'Legal')
const SharePage = named(() => import('./pages/SharePage.tsx'), 'SharePage')
const Events = named(() => import('./pages/drive/Events.tsx'), 'Events')
const PartsPage = named(() => import('./pages/Parts.tsx'), 'PartsPage')
const modelPage = () => import('./pages/discover/ModelPage.tsx')
const ModelPage = named(modelPage, 'ModelPage')
const ComparePage = named(() => import('./pages/discover/Compare.tsx'), 'ComparePage')
const MatchPage = named(() => import('./pages/discover/Match.tsx'), 'MatchPage')
const RulesPage = named(() => import('./pages/discover/Rules.tsx'), 'RulesPage')
const DiscoverHub = named(discover, 'DiscoverHub')
const Auctions = named(discover, 'Auctions')
const Partners = named(discover, 'Partners')
const Journey = named(discover, 'Journey')
const DriveHub = named(drive, 'DriveHub')
const RoadsExplorer = named(drive, 'RoadsExplorer')
const RoadDetail = named(drive, 'RoadDetail')
const Atlas = named(drive, 'Atlas')
const OwnHub = named(own, 'OwnHub')
const Garage = named(own, 'Garage')
const Builder = lazy(() => import('./pages/drive/Builder.tsx'))
const Simulator = lazy(() => import('./pages/own/Simulator.tsx'))
const BuildStudio = lazy(() => import('./pages/own/BuildStudio.tsx'))
const Maintenance = lazy(() => import('./pages/own/Maintenance.tsx'))
const Passport = lazy(() => import('./pages/own/Passport.tsx'))

// Detailseiten in einer ruhigen Minute vorladen, damit das Bild beim Öffnen ohne Pause weiterwächst
if (typeof window !== 'undefined')
  setTimeout(() => {
    for (const load of [modelPage, drive, own]) load().catch(() => {})
  }, 2500)

type World = 'discover' | 'drive' | 'own'

function useSub(world: World): SubItem[] {
  const { lang } = useT()
  const en = lang === 'en'
  if (world === 'discover')
    return [
      { to: 'discover', label: en ? 'Overview' : 'Übersicht' },
      { to: 'discover/search', label: en ? 'Vehicle search' : 'Fahrzeugsuche' },
      { to: 'discover/match', label: en ? 'Car matcher' : 'Autofinder' },
      { to: 'discover/auctions', label: en ? 'Auction houses' : 'Auktionshäuser' },
      { to: 'discover/partners', label: en ? 'Import partners' : 'Import-Partner' },
      { to: 'discover/calculator', label: en ? 'Calculator' : 'Importrechner' },
      { to: 'discover/journey', label: 'Import-Journey' },
      { to: 'discover/rules', label: en ? 'Import rules' : 'Importregeln' },
      { to: 'discover/service', label: 'Service' },
    ]
  if (world === 'drive')
    return [
      { to: 'drive', label: en ? 'Overview' : 'Übersicht' },
      { to: 'drive/roads', label: 'Roads' },
      { to: 'drive/builder', label: 'Roadtrip-Builder' },
      { to: 'drive/atlas', label: 'Automotive Atlas' },
      { to: 'drive/events', label: 'Events' },
      { to: 'drive/rent', label: en ? 'Rent' : 'Mieten' },
    ]
  return [
    { to: 'own', label: en ? 'Overview' : 'Übersicht' },
    { to: 'own/garage', label: 'Garage' },
    { to: 'own/simulator', label: en ? 'Ownership' : 'Unterhalt' },
    { to: 'own/build', label: 'Build Studio' },
    { to: 'own/parts', label: en ? 'Workshops' : 'Werkstätten' },
    { to: 'own/maintenance', label: en ? 'Maintenance' : 'Wartung' },
    { to: 'own/passport', label: 'Passport' },
  ]
}

function Page({ path, query }: { path: string[]; query: URLSearchParams }): ReactNode {
  const [w, sub, id] = path
  if (!w) return <Home />
  if (w === 'data' && !sub) return <DataPage />
  if (w === 'licenses' && !sub) return <Licenses />
  if (w === 'share' && (sub || query.get('c'))) return <SharePage code={sub ?? query.get('c')!} />
  if ((w === 'privacy' || w === 'imprint') && !sub) return <Legal kind={w} />
  if (w === 'discover') {
    if (!sub) return <DiscoverHub />
    if (sub === 'search') return <Markets query={query} />
    if (sub === 'compare') return <ComparePage />
    if (sub === 'auctions') return <Auctions />
    if (sub === 'partners') return <Partners />
    if (sub === 'calculator') return <Import />
    if (sub === 'journey') return <Journey vehicleId={id} />
    if (sub === 'models' && id) return <ModelPage id={id} />
    if (sub === 'match') return <MatchPage />
    if (sub === 'rules') return <RulesPage id={id} />
    if (sub === 'service') return <Service />
  }
  if (w === 'drive') {
    if (!sub) return <DriveHub />
    if (sub === 'roads') return id ? <RoadDetail id={id} /> : <RoadsExplorer />
    if (sub === 'builder') return <Builder tripId={id} />
    if (sub === 'atlas') return <Atlas countryId={id} />
    if (sub === 'rent') return <Rent />
    if (sub === 'events') return <Events />
  }
  if (w === 'own') {
    if (!sub) return <OwnHub />
    if (sub === 'garage') return <Garage vehicleId={id} />
    if (sub === 'simulator') return <Simulator vehicleId={id} />
    if (sub === 'build') return <BuildStudio vehicleId={id} />
    if (sub === 'parts') return <PartsPage />
    if (sub === 'maintenance') return <Maintenance vehicleId={id} />
    if (sub === 'passport') return <Passport vehicleId={id} />
  }
  return <NotFound />
}

/** Abschnitt, der als Anker gemeint ist (z. B. #/discover/calculator/rechner) */
function anchorOf(path: string[]): string | undefined {
  const [w, sub, third] = path
  if (w === 'discover' && (sub === 'calculator' || sub === 'service' || sub === 'search')) return third
  return undefined
}

export default function App() {
  useHtmlLang()
  const route = useRoute()
  const { t, lang, setLang } = useT()
  const count = useStore((s) => s.vehicles.length)
  const world = (['discover', 'drive', 'own'].includes(route.path[0]) ? route.path[0] : null) as World | null
  const subItems = useSub(world ?? 'discover')
  const activeSub = world ? (route.path[1] ? `${world}/${route.path[1]}` : world) : ''
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })
  useAnchor(anchorOf(route.path))

  useEffect(() => {
    const names: Record<string, string> = { discover: 'Discover', drive: 'Drive', own: 'Own', data: t('nav.data'), privacy: lang === 'en' ? 'Privacy' : 'Datenschutz', imprint: lang === 'en' ? 'Imprint' : 'Impressum', licenses: lang === 'en' ? 'Licences' : 'Lizenzen', share: lang === 'en' ? 'Shared' : 'Geteilt' }
    if (['models', 'roads', 'atlas'].includes(route.path[1]) && route.path[2]) return // Detailseite setzt ihren Titel selbst
    const sub = route.path[1] ? subItems.find((x) => x.to === route.path[0] + '/' + route.path[1])?.label : undefined
    document.title = route.path[0] ? `${sub ?? names[route.path[0]] ?? '404'} · ${BRAND.name}` : `${BRAND.name} · ${BRAND.claim}`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.path, t, lang, world])

  const top = [
    { id: 'discover', label: t('nav.discover'), icon: Compass },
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

      {world && <SubNav items={subItems} active={activeSub} />}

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
            <a href={href('discover/search')}>{lang === 'en' ? 'Vehicle search' : 'Fahrzeugsuche'}</a>
            <a href={href('discover/match')}>{lang === 'en' ? 'Car matcher' : 'Autofinder'}</a>
            <a href={href('discover/auctions')}>{lang === 'en' ? 'Auction houses' : 'Auktionshäuser'}</a>
            <a href={href('discover/partners')}>{lang === 'en' ? 'Import partners' : 'Import-Partner'}</a>
            <a href={href('discover/calculator')}>{lang === 'en' ? 'Import calculator' : 'Importrechner'}</a>
          </nav>
          <nav>
            <b>Drive</b>
            <a href={href('drive/roads')}>Roads</a>
            <a href={href('drive/builder')}>Roadtrip-Builder</a>
            <a href={href('drive/atlas')}>Automotive Atlas</a>
            <a href={href('drive/rent')}>{lang === 'en' ? 'Rent' : 'Mieten'}</a>
          </nav>
          <nav>
            <b>Own</b>
            <a href={href('own/garage')}>Garage</a>
            <a href={href('own/simulator')}>{lang === 'en' ? 'Ownership simulator' : 'Unterhalt'}</a>
            <a href={href('own/parts')}>{lang === 'en' ? 'Workshops' : 'Werkstätten'}</a>
            <a href={href('own/maintenance')}>{lang === 'en' ? 'Maintenance' : 'Wartung'}</a>
            <a href={href('own/passport')}>Passport</a>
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
          </a>
        ))}
        <a href={href('own/garage')} className={activeSub === 'own/garage' ? 'on' : ''}>
          <Warehouse size={20} />
          <span>{t('nav.garage')}</span>
        </a>
      </nav>
    </MotionConfig>
  )
}

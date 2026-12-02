// Die Bereiche Import und Drive: je ein Kopf, darunter Reiter statt einer zweiten Menüleiste.
// Import ist ein geführter Ablauf in fünf Schritten (Kosten → Regeln → Helfer → Checkliste → Anfrage).
// Die Inhalte sind die bisherigen Seiten, eingebettet ohne eigenen Kopf.
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { lazy, Suspense, type ReactNode } from 'react'
import { AreaTabs, Embedded, PageHead, img } from '../components/ui.tsx'
import { roadImg } from '../data/roads.ts'
import { useT } from '../i18n/i18n.ts'
import { href } from '../lib/router.ts'

const named = <K extends string>(load: () => Promise<Record<K, unknown>>, key: K) =>
  lazy(() =>
    load().then((m) => ({
      default: m[key] as React.ComponentType<Record<string, unknown>>,
    })),
  )
const discover = () => import('./discover/Discover.tsx')
const drive = () => import('./drive/Drive.tsx')
const Calculator = named(() => import('./Import.tsx'), 'Import')
const RulesPage = named(() => import('./discover/Rules.tsx'), 'RulesPage')
const Partners = named(discover, 'Partners')
const Auctions = named(discover, 'Auctions')
const Journey = named(discover, 'Journey')
const Service = named(() => import('./Service.tsx'), 'Service')
const RoadsExplorer = named(drive, 'RoadsExplorer')
const Atlas = named(drive, 'Atlas')
const Builder = lazy(() => import('./drive/Builder.tsx'))
const Events = named(() => import('./drive/Events.tsx'), 'Events')
const Rent = named(() => import('./Rent.tsx'), 'Rent')

const Body = ({ children }: { children: ReactNode }) => (
  <Embedded.Provider value>
    <Suspense fallback={<div className="page-loading" aria-busy="true" />}>{children}</Suspense>
  </Embedded.Provider>
)

export const IMPORT_STEPS = ['cost', 'rules', 'help', 'journey', 'request'] as const

export function ImportArea({ step, id }: { step?: string; id?: string }) {
  const { tx } = useT()
  const s = (IMPORT_STEPS as readonly string[]).includes(step ?? '') ? step! : 'cost'
  const steps = [
    {
      id: 'cost',
      to: 'import',
      label: tx('Kosten', 'Costs'),
      next: tx('Weiter: Was gilt bei der Einfuhr?', 'Next: what are the rules?'),
    },
    {
      id: 'rules',
      to: 'import/rules',
      label: tx('Regeln', 'Rules'),
      next: tx('Weiter: Wer hilft beim Kauf?', 'Next: who can help?'),
    },
    {
      id: 'help',
      to: 'import/help',
      label: tx('Helfer', 'Helpers'),
      next: tx('Weiter: Schritte abhaken', 'Next: tick off the steps'),
    },
    {
      id: 'journey',
      to: 'import/journey',
      label: tx('Checkliste', 'Checklist'),
      next: tx('Weiter: Hilfe anfragen', 'Next: ask for help'),
    },
    {
      id: 'request',
      to: 'import/request',
      label: tx('Anfrage', 'Request'),
      next: '',
    },
  ]
  const k = steps.findIndex((x) => x.id === s)
  const sub: Record<string, string> = {
    cost: tx(
      'Was ein Auto aus Japan, den USA, Großbritannien oder Australien bis vor deine Tür kostet: Kaufpreis, Fracht, Zoll, Steuer und Zulassung, mit Spanne.',
      'What a car from Japan, the USA, the UK or Australia costs to your door: price, freight, duty, tax and registration, with a range.',
    ),
    rules: tx('Zoll, Steuer und Zulassung nach Ziel- und Herkunftsland, jeweils mit amtlicher Quelle.', 'Duty, tax and registration by destination and origin, each with an official source.'),
    help: tx('Agenten, Importeure und Speditionen mit veröffentlichten Preisen, dazu die Auktionshäuser als Verzeichnis.', 'Agents, importers and shippers with published prices, plus the auction houses as a directory.'),
    journey: tx('Neun Schritte, die jeder Import durchläuft. Abhaken pro Auto, der Status in der Garage zieht mit.', 'Nine steps every import goes through. Tick them per car; the garage status follows.'),
    request: tx('Alle Eckdaten in einer Anfrage, ohne Konto.', 'All key facts in one request, no account.'),
  }
  return (
    <>
      <PageHead
        compact
        eyebrow={`Import · ${tx('Schritt', 'Step')} ${k + 1} ${tx('von', 'of')} 5`}
        title={
          <>
            {tx('Ehrlich durchrechnen, ', 'Calculate honestly, ')}
            <em>{tx('sicher holen.', 'import safely.')}</em>
          </>
        }
        sub={sub[s]}
        images={[img('import-port'), img('cars/r34')]}
      />
      <AreaTabs steps label={tx('Schritte des Imports', 'Import steps')} active={s} items={steps} />
      <Body>
        {s === 'cost' && <Calculator />}
        {s === 'rules' && <RulesPage id={id} />}
        {s === 'help' && (
          <>
            <h2 className="area-h">{tx('Agenten, Importeure, Speditionen', 'Agents, importers, shippers')}</h2>
            <Partners />
            <h2 className="area-h">{tx('Auktionshäuser der Welt', 'Auction houses worldwide')}</h2>
            <Auctions />
          </>
        )}
        {s === 'journey' && <Journey vehicleId={id} />}
        {s === 'request' && <Service />}
      </Body>
      <nav className="step-nav section narrow" aria-label={tx('Nächster Schritt', 'Next step')}>
        {k > 0 ? (
          <a className="btn" href={href(steps[k - 1].to)}>
            <ArrowLeft size={15} /> {steps[k - 1].label}
          </a>
        ) : (
          <span />
        )}
        {k < steps.length - 1 && (
          <a className="btn primary" href={href(steps[k + 1].to)}>
            {steps[k].next} <ArrowRight size={15} />
          </a>
        )}
      </nav>
    </>
  )
}

export const DRIVE_TABS = ['roads', 'builder', 'events', 'atlas'] as const

export function DriveArea({ tab, id }: { tab?: string; id?: string }) {
  const { tx } = useT()
  const t = (DRIVE_TABS as readonly string[]).includes(tab ?? '') ? tab! : 'roads'
  return (
    <>
      <PageHead
        compact
        eyebrow="Drive"
        title={
          <>
            {tx('Straßen, für die man ', 'Roads worth ')}
            <em>{tx('ein Auto kauft.', 'buying a car for.')}</em>
          </>
        }
        images={[roadImg('stelvio'), roadImg('bigsur'), roadImg('trollstigen')]}
      />
      <AreaTabs
        label={tx('Bereiche von Drive', 'Drive sections')}
        active={t}
        items={[
          { id: 'roads', to: 'drive', label: tx('Straßen', 'Roads') },
          {
            id: 'builder',
            to: 'drive/builder',
            label: tx('Roadtrip planen', 'Plan a trip'),
          },
          { id: 'events', to: 'drive/events', label: 'Events' },
          {
            id: 'atlas',
            to: 'drive/atlas',
            label: tx('Länder & Mieten', 'Countries & rentals'),
          },
        ]}
      />
      <Body>
        {t === 'roads' && <RoadsExplorer />}
        {t === 'builder' && <Builder tripId={id} />}
        {t === 'events' && <Events />}
        {t === 'atlas' && (
          <>
            <Atlas countryId={id} />
            {!id && (
              <>
                <h2 className="area-h">{tx('Sportwagen mieten', 'Rent a sports car')}</h2>
                <Rent />
              </>
            )}
          </>
        )}
      </Body>
    </>
  )
}

// Alle Funktionen als waagerechte Bildreihe: Bild, Name, ein kurzer Satz wozu. Ein Tipp öffnet die Funktion.
// Wischen am Handy, Pfeile oder Mausrad am Desktop.
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef } from 'react'
import { EASE, img } from './ui.tsx'
import { roadImg } from '../data/roads.ts'
import { useT } from '../i18n/i18n.ts'
import { href } from '../lib/router.ts'

type F = { to: string; area: string; img: string; de: [string, string]; en: [string, string] }

const FEATURES: F[] = [
  { to: 'discover', area: 'Discover', img: img('cars/r34'), de: ['Fahrzeugsuche', 'Über 1.100 Modelle filtern'], en: ['Vehicle search', 'Filter over 1,100 models'] },
  { to: 'discover/match', area: 'Discover', img: img('cars/esprit'), de: ['Autofinder', 'Das passende Auto in wenigen Fragen'], en: ['Car matcher', 'The right car in a few questions'] },
  { to: 'discover/compare', area: 'Discover', img: img('cars/s15'), de: ['Vergleich', 'Drei Modelle nebeneinander'], en: ['Compare', 'Three models side by side'] },
  { to: 'import', area: 'Import', img: img('import-port'), de: ['Importrechner', 'Was es bis vor die Tür kostet'], en: ['Import calculator', 'What it costs to your door'] },
  { to: 'import/rules', area: 'Import', img: img('import-ship'), de: ['Importregeln', 'Zoll und Zulassung je Land'], en: ['Import rules', 'Duty and registration by country'] },
  { to: 'import/help', area: 'Import', img: img('tatsumi'), de: ['Partner & Auktionen', 'Wer beim Kauf hilft'], en: ['Partners & auctions', 'Who helps you buy'] },
  { to: 'import/journey', area: 'Import', img: img('cars/mustang'), de: ['Import-Checkliste', 'Neun Schritte zum Abhaken'], en: ['Import checklist', 'Nine steps to tick off'] },
  { to: 'drive', area: 'Drive', img: roadImg('stelvio'), de: ['Traumstraßen', 'Straßen mit 3D-Karte'], en: ['Great roads', 'Roads with 3D maps'] },
  { to: 'drive/builder', area: 'Drive', img: roadImg('bigsur'), de: ['Roadtrip planen', 'Etappen, Tankstopps, GPX'], en: ['Plan a trip', 'Stages, fuel stops, GPX'] },
  { to: 'drive/events', area: 'Drive', img: img('rent-track'), de: ['Events', 'Messen, Rallyes, Rennen'], en: ['Events', 'Shows, rallies, races'] },
  { to: 'drive/atlas', area: 'Drive', img: img('rent-supra'), de: ['Länder & Mieten', 'Autoländer, Sportwagen mieten'], en: ['Countries & rentals', 'Car countries, rent a sports car'] },
  { to: 'own', area: 'Own', img: img('fuji-lakes'), de: ['Garage', 'Alle deine Autos an einem Ort'], en: ['Garage', 'All your cars in one place'] },
  { to: 'own/compare', area: 'Own', img: img('cars/fd'), de: ['Unterhalt', 'Was ein Auto über Jahre kostet'], en: ['Running costs', 'What a car costs over the years'] },
  { to: 'own/parts', area: 'Own', img: img('parts-engine'), de: ['Werkstätten', 'Betriebe in deiner Nähe'], en: ['Workshops', 'Garages near you'] },
  { to: 'own', area: 'Own', img: img('parts-wheel'), de: ['Wartung & Passport', 'Termine und Geschichte deines Autos'], en: ['Service & passport', 'Due dates and your car’s history'] },
]

export function FeatureRail() {
  const { tx, lang } = useT()
  const row = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <section className="section frail">
      <div className="frail-head">
        <h2>{tx('Alles auf einen Blick', 'Everything at a glance')}</h2>
        <div className="frail-arrows">
          <button className="icon-btn" onClick={() => scroll(-1)} aria-label={tx('Zurück', 'Back')}>
            <ArrowLeft size={18} />
          </button>
          <button className="icon-btn" onClick={() => scroll(1)} aria-label={tx('Weiter', 'Next')}>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
      <div className="frail-row" ref={row}>
        {FEATURES.map((f, k) => {
          const [name, text] = lang === 'en' ? f.en : f.de
          return (
            <motion.a key={f.to + k} className="frail-card" href={href(f.to)} initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-20px' }} transition={{ duration: 0.6, delay: Math.min(k, 6) * 0.05, ease: EASE }}>
              <img src={f.img} alt="" loading="lazy" />
              <span className="frail-shade" />
              <span className="frail-text">
                <small>{f.area}</small>
                <b>{name}</b>
                <span>{text}</span>
              </span>
            </motion.a>
          )
        })}
      </div>
    </section>
  )
}

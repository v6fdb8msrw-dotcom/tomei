// Schnellsuche über alles (⌘K, Strg+K oder „/“), angelehnt an das Command Center von ROCKY:
// Modelle, Straßen, eigene Autos und alle Bereiche in einer Liste, mit Pfeiltasten und Enter.
import { ArrowRight, Car, CornerDownLeft, LayoutGrid, Route as RouteIcon, Search, Warehouse } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ROADS } from '../data/roads.ts'
import { DIR_COUNTRY } from '../data/directory.ts'
import { useT } from '../i18n/i18n.ts'
import { navigate } from '../lib/router.ts'
import { useStore } from '../store/store.ts'
import { vehicleTitle } from './ui.tsx'
import { loadCatalogue, suggest, type CarModel } from './ModelFinder.tsx'

type Item = { id: string; label: string; hint: string; icon: LucideIcon; to: string; key: string }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

let openPalette: (() => void) | null = null
/** Öffnet die Schnellsuche von überall (z. B. Lupe in der Navigation) */
export const showPalette = () => openPalette?.()

export function CommandPalette() {
  const { tx, lang } = useT()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [cat, setCat] = useState<CarModel[]>([])
  const input = useRef<HTMLInputElement>(null)
  const vehicles = useStore((s) => s.vehicles)

  useEffect(() => {
    openPalette = () => setOpen(true)
    const key = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '') || (e.target as HTMLElement)?.isContentEditable
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') (e.preventDefault(), setOpen((o) => !o))
      else if (e.key === '/' && !typing) (e.preventDefault(), setOpen(true))
    }
    addEventListener('keydown', key)
    return () => {
      removeEventListener('keydown', key)
      openPalette = null
    }
  }, [])
  useEffect(() => {
    if (!open) return
    setQ('')
    setSel(0)
    loadCatalogue().then(setCat)
    requestAnimationFrame(() => input.current?.focus())
  }, [open])

  const pages: Item[] = useMemo(() => {
    const p = (to: string, de: string, en: string, icon: LucideIcon = LayoutGrid): Item => ({ id: 'p-' + to, label: lang === 'en' ? en : de, hint: tx('Bereich', 'Section'), icon, to, key: norm(de + ' ' + en) })
    return [
      p('discover/search', 'Fahrzeugsuche', 'Vehicle search', Search),
      p('discover/match', 'Autofinder', 'Car matcher'),
      p('discover/calculator', 'Importrechner', 'Import calculator'),
      p('discover/auctions', 'Auktionshäuser', 'Auction houses'),
      p('discover/partners', 'Import-Partner', 'Import partners'),
      p('discover/rules', 'Importregeln', 'Import rules'),
      p('drive/roads', 'Traumstraßen', 'Great roads', RouteIcon),
      p('drive/builder', 'Roadtrip planen', 'Plan a road trip', RouteIcon),
      p('drive/events', 'Events und Treffen', 'Events and meets'),
      p('drive/atlas', 'Automotive Atlas', 'Automotive atlas'),
      p('own/garage', 'Garage', 'Garage', Warehouse),
      p('own/simulator', 'Unterhalt und Vergleich', 'Ownership and comparison'),
      p('own/parts', 'Werkstätten', 'Workshops'),
      p('own/maintenance', 'Wartung', 'Maintenance'),
      p('own/passport', 'Passport', 'Passport'),
      p('data', 'Meine Daten und Sicherung', 'My data and backup'),
    ]
  }, [lang, tx])

  const items: Item[] = useMemo(() => {
    const w = norm(q.trim())
    const mine: Item[] = vehicles.map((v) => ({ id: 'v-' + v.id, label: vehicleTitle(v), hint: tx('Deine Garage', 'Your garage'), icon: Warehouse, to: 'own/garage/' + v.id, key: norm(vehicleTitle(v)) }))
    if (!w) return [...mine.slice(0, 3), ...pages.slice(0, 8)]
    const has = (k: string) => w.split(' ').every((x) => k.includes(x))
    const models: Item[] = suggest(cat, q, 6).map((m) => ({ id: 'm-' + m.id, label: m.n, hint: `${DIR_COUNTRY[m.cc]?.flag ?? ''} ${m.y0 ?? ''}`.trim(), icon: Car, to: 'discover/models/' + m.id, key: '' }))
    const roads: Item[] = ROADS.filter((r) => has(norm(r.name + ' ' + (r.local ?? '') + ' ' + r.region)))
      .slice(0, 4)
      .map((r) => ({ id: 'r-' + r.id, label: r.name, hint: r.region, icon: RouteIcon, to: 'drive/roads/' + r.id, key: '' }))
    return [...mine.filter((x) => has(x.key)), ...models, ...roads, ...pages.filter((x) => has(x.key))].slice(0, 12)
  }, [q, cat, vehicles, pages, tx])

  const go = (it: Item | undefined) => {
    if (!it) return
    setOpen(false)
    navigate(it.to)
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'ArrowDown') (e.preventDefault(), setSel((s) => Math.min(s + 1, items.length - 1)))
    else if (e.key === 'ArrowUp') (e.preventDefault(), setSel((s) => Math.max(s - 1, 0)))
    else if (e.key === 'Enter') (e.preventDefault(), go(items[sel]))
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="cp-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <motion.div className="cp" role="dialog" aria-modal="true" aria-label={tx('Schnellsuche', 'Quick search')} initial={{ opacity: 0, y: -12, scale: 0.98, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}>
            <label className="cp-search">
              <Search size={18} />
              <input
                ref={input}
                value={q}
                onChange={(e) => (setQ(e.target.value), setSel(0))}
                onKeyDown={onKey}
                placeholder={tx('Modell, Straße, Werkzeug …', 'Model, road, tool …')}
                aria-label={tx('Suchen', 'Search')}
                role="combobox"
                aria-expanded
                aria-controls="cp-list"
                aria-activedescendant={items[sel] ? 'cp-' + items[sel].id : undefined}
                autoComplete="off"
              />
              <kbd>esc</kbd>
            </label>
            <ul id="cp-list" role="listbox" className="cp-list">
              {items.map((it, i) => (
                <li key={it.id} id={'cp-' + it.id} role="option" aria-selected={i === sel} className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onMouseDown={(e) => (e.preventDefault(), go(it))}>
                  <it.icon size={16} />
                  <b>{it.label}</b>
                  <small>{it.hint}</small>
                  {i === sel ? <CornerDownLeft size={14} /> : <ArrowRight size={14} className="cp-arrow" />}
                </li>
              ))}
              {!items.length && <li className="cp-empty">{tx('Nichts gefunden.', 'Nothing found.')}</li>}
            </ul>
            <p className="cp-foot">
              <span>
                <kbd>↑</kbd> <kbd>↓</kbd> {tx('wählen', 'select')}
              </span>
              <span>
                <kbd>↵</kbd> {tx('öffnen', 'open')}
              </span>
              <span>
                <kbd>⌘</kbd> <kbd>K</kbd> {tx('überall', 'anywhere')}
              </span>
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

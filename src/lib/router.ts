// Router mit echten Adressen (/tomei/discover/models/…), damit Suchmaschinen jede Seite einzeln finden.
// In der Claude-App (eine Datei im Rahmen) laufen die Adressen weiter über „#/…“ (__HASH_ROUTER__).
// Alte Adressen (#/…, Version 1 wie #/markets) leiten auf die neuen weiter, geteilte Links bleiben gültig.
import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

declare const __HASH_ROUTER__: boolean
export const HASH_MODE: boolean = typeof __HASH_ROUTER__ !== 'undefined' && __HASH_ROUTER__

export type Route = { path: string[]; raw: string; query: URLSearchParams }

const LEGACY: Record<string, string> = {
  home: '',
  markets: 'discover/search',
  service: 'discover/service',
  spots: 'drive/atlas/jp',
  rent: 'drive/rent',
  parts: 'own/build',
}

/** Basis der Seite, z. B. „/tomei/“ (aus vite base) */
const BASE = (() => {
  const b = import.meta.env.BASE_URL || '/'
  return b.startsWith('/') ? (b.endsWith('/') ? b : b + '/') : '/'
})()

const safeDecode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** Aufbau seit Dezember 2026: vier Bereiche ohne Untermenü (Discover · Import · Drive · Own).
 *  Frühere Adressen werden hier auf die neuen abgebildet, damit alte Links und Lesezeichen weiter gehen. */
export function canonical(path: string[]): string[] {
  const [w, sub, id] = path
  const rest = path.slice(2)
  if (w === 'discover') {
    if (sub === 'search') return ['discover']
    if (sub === 'auctions' || sub === 'partners') return ['import', 'help']
    if (sub === 'calculator') return ['import']
    if (sub === 'journey') return ['import', 'journey', ...rest]
    if (sub === 'rules') return ['import', 'rules', ...rest]
    if (sub === 'service') return ['import', 'request']
  }
  if (w === 'drive') {
    if (sub === 'roads' && !id) return ['drive']
    if (sub === 'rent') return ['drive', 'atlas']
  }
  if (w === 'own') {
    if (sub === 'garage' && !id) return ['own']
    const tab: Record<string, string> = { simulator: 'costs', build: 'build', maintenance: 'service', passport: 'passport' }
    if (sub && tab[sub]) return id ? ['own', 'garage', id, tab[sub]] : sub === 'simulator' ? ['own', 'compare'] : ['own']
  }
  return path
}

/** „discover?mk=Toyota“ → Route */
export function parseRoute(text: string): Route {
  const [p, q = ''] = text.replace(/^#?\/?/, '').split('?')
  const raw = safeDecode(p).replace(/\/+$/, '')
  let path = raw ? raw.split('/').filter(Boolean) : []
  if (path[0] && path[0] in LEGACY) path = [...LEGACY[path[0]].split('/').filter(Boolean), ...path.slice(1)]
  path = canonical(path)
  const query = new URLSearchParams(q)
  return { path, raw: path.join('/') + (q ? '?' + q : ''), query }
}
/** frühere Funktion für #-Adressen, bleibt für Tests und alte Aufrufe */
export const parseHash = (hash: string) => parseRoute(hash)

function current(): Route {
  if (HASH_MODE) return parseRoute(location.hash)
  // alter #-Link auf der Webseite: einmal auf die echte Adresse umstellen
  if (/^#\//.test(location.hash)) {
    const r = parseRoute(location.hash)
    history.replaceState(null, '', BASE + r.raw)
    return r
  }
  const rel = location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : location.pathname.replace(/^\//, '')
  const r = parseRoute(rel.replace(/index\.html$/, '') + location.search)
  // frühere Adresse: in der Adresszeile auf die neue umstellen
  if (r.path.join('/') !== safeDecode(rel).replace(/index\.html$/, '').replace(/\/+$/, '')) history.replaceState(null, '', BASE + r.raw)
  return r
}

/** Link-Ziel für einen Pfad wie „discover/models/q1234“ (auch mit „?filter=…“) */
export const href = (path: string) => (HASH_MODE ? '#/' : BASE) + parseRoute(path).raw

const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/* Übergang Kachel → Detailseite: Nur das angeklickte Bild bekommt für den Moment einen gemeinsamen Namen.
   Bilder tragen data-vt="road-<id>" (Straßen), "model-<id>" (Modelle) oder "veh-<id>" (Garage). */
const DETAIL: Record<string, string> = { 'drive/roads': 'road-', 'discover/models': 'model-', 'own/garage': 'veh-' }
const vtKey = (p: string[]) => (p.length === 3 && DETAIL[p[0] + '/' + p[1]] ? DETAIL[p[0] + '/' + p[1]] + p[2] : undefined)
function vtElement(key: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(`[data-vt="${CSS.escape(key)}"]`)].find((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight
  })
}

// Zurück im Browser: dorthin, wo man vorher in der Liste war
const scrolls = new Map<string, number>()
let byLink = false
const CHANGE = 'tomei:route'

/** Navigieren mit View Transition (Shared-Element-Übergänge per view-transition-name), sonst sofort.
 *  replace: ohne neuen Verlaufseintrag (z. B. Filter ändern) */
export function navigate(path: string, opts: { replace?: boolean } = {}) {
  const target = href(path)
  if (HASH_MODE) {
    if (location.hash === target) return
    byLink = !opts.replace
    if (opts.replace) {
      history.replaceState(null, '', target)
      dispatchEvent(new Event(CHANGE))
    } else location.hash = target
    return
  }
  if (location.pathname + location.search === target) return
  byLink = !opts.replace
  if (opts.replace) history.replaceState(null, '', target)
  else history.pushState(null, '', target)
  dispatchEvent(new Event(CHANGE))
}

/** interne Links ohne Neuladen öffnen (normale <a href> bleiben für Suchmaschinen und „In neuem Tab“) */
function interceptLinks(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = (e.target as Element | null)?.closest?.('a')
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return
  const h = a.getAttribute('href') ?? ''
  if (HASH_MODE) {
    if (h.startsWith('#/')) byLink = true
    return
  }
  let path: string | null = null
  if (h.startsWith('#/')) path = h.slice(2)
  else if (a.origin === location.origin && a.pathname.startsWith(BASE) && !/\.[a-z0-9]{2,5}$/i.test(a.pathname)) path = a.pathname.slice(BASE.length) + a.search
  if (path === null) return
  e.preventDefault()
  navigate(path)
}

export function useRoute(): Route {
  const [route, setRoute] = useState(current)
  useEffect(() => {
    let cur = current()
    let y = scrollY
    const onScroll = () => (y = scrollY)
    const on = () => {
      const next = current()
      const prev = cur
      cur = next
      const samePage = next.path.join('/') === prev.path.join('/')
      scrolls.set(prev.raw, y)
      const top = byLink ? 0 : (scrolls.get(next.raw) ?? 0)
      byLink = false
      const apply = () => {
        flushSync(() => setRoute(next))
        if (!samePage) scrollTo({ top, behavior: 'instant' })
      }
      type VT = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> }
      const doc = document as Document & { startViewTransition?: (cb: () => void) => VT }
      if (samePage || !doc.startViewTransition || reduceMotion() || document.hidden) {
        apply()
        return
      }
      const key = vtKey(next.path) ?? vtKey(prev.path)
      const from = key ? vtElement(key) : undefined
      let to: HTMLElement | undefined
      from?.style.setProperty('view-transition-name', 'tomei-hero')
      const vt = doc.startViewTransition(() => {
        from?.style.removeProperty('view-transition-name')
        apply()
        to = key && from ? vtElement(key) : undefined
        to?.style.setProperty('view-transition-name', 'tomei-hero')
      })
      // Schnelles Weiterklicken bricht den vorigen Übergang ab; das ist kein Fehler
      const quiet = () => {}
      vt.ready.catch(quiet)
      vt.finished.catch(quiet).then(() => to?.style.removeProperty('view-transition-name'))
      vt.updateCallbackDone.catch(quiet)
    }
    addEventListener(HASH_MODE ? 'hashchange' : 'popstate', on)
    addEventListener(CHANGE, on)
    addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('click', interceptLinks)
    return () => {
      removeEventListener(HASH_MODE ? 'hashchange' : 'popstate', on)
      removeEventListener(CHANGE, on)
      removeEventListener('scroll', onScroll)
      document.removeEventListener('click', interceptLinks)
    }
  }, [])
  return route
}

/** Abschnitt per id anspringen (z. B. discover/calculator/rechner) */
export function useAnchor(anchor: string | undefined) {
  useEffect(() => {
    if (!anchor) return
    const t = setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }), 120)
    return () => clearTimeout(t)
  }, [anchor])
}

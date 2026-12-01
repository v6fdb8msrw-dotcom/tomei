// Startanimation im Stil von ROCKY: Partikel fliegen zum Schriftzug zusammen, die Buchstaben werden scharf,
// dann blendet alles weich in die Seite über. Nur beim ersten Aufruf der Startseite je Sitzung, Klick oder Taste
// überspringt, bei „Bewegung reduzieren“ gar nicht. Reines 2D-Canvas, keine zusätzliche Bibliothek.
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { BRAND } from '../config/brand.ts'
import { useT } from '../i18n/i18n.ts'

const KEY = BRAND.storagePrefix + '.intro'
const DURATION = 2900

export function shouldShowIntro(): boolean {
  if (typeof window === 'undefined') return false
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (location.hash.replace(/^#\/?/, '') !== '' || /\/(discover|drive|own|share|data|privacy|imprint|licenses)(\/|$)/.test(location.pathname)) return false
  try {
    if (sessionStorage.getItem(KEY)) return false
    sessionStorage.setItem(KEY, '1')
  } catch {
    return false
  }
  return true
}

type P = { x: number; y: number; tx: number; ty: number; vx: number; vy: number; r: number; c: string; d: number }

/** Zielpunkte: Pixel des Schriftzugs, grob abgetastet */
function targets(w: number, h: number, size: number): { x: number; y: number }[] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')!
  x.fillStyle = '#000'
  x.font = `700 ${size}px Manrope Variable, Manrope, system-ui, sans-serif`
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(BRAND.ascii, w / 2, h / 2)
  const data = x.getImageData(0, 0, w, h).data
  const step = Math.max(3, Math.round(size / 26))
  const out: { x: number; y: number }[] = []
  for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) if (data[(yy * w + xx) * 4 + 3] > 128) out.push({ x: xx, y: yy })
  return out
}

function Particles({ gather }: { gather: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const gatherRef = useRef(gather)
  gatherRef.current = gather
  useEffect(() => {
    const cv = ref.current!
    const dpr = Math.min(2, devicePixelRatio || 1)
    const w = innerWidth
    const h = innerHeight
    cv.width = w * dpr
    cv.height = h * dpr
    const ctx = cv.getContext('2d')!
    ctx.scale(dpr, dpr)
    const size = Math.min(w * 0.22, 190)
    const T = targets(w, h, size)
    const cols = ['#222624', '#294D47', '#294D47', '#7D8380']
    const ps: P[] = T.map((t, i) => {
      const a = Math.random() * Math.PI * 2
      const dist = Math.max(w, h) * (0.45 + Math.random() * 0.5)
      return { x: w / 2 + Math.cos(a) * dist, y: h / 2 + Math.sin(a) * dist, tx: t.x, ty: t.y, vx: 0, vy: 0, r: 0.8 + Math.random() * 1.3, c: i % 41 === 0 ? '#D64B3C' : cols[i % cols.length], d: Math.random() * 0.5 }
    })
    let raf = 0
    const t0 = performance.now()
    const frame = (now: number) => {
      const t = (now - t0) / 1000
      ctx.clearRect(0, 0, w, h)
      for (const p of ps) {
        if (t < p.d) continue
        // Federkraft zum Ziel, leichte Dämpfung: wirkt wie ein Schwarm, der einrastet
        const k = gatherRef.current ? 0.055 : 0.012
        p.vx = (p.vx + (p.tx - p.x) * k) * 0.82
        p.vy = (p.vy + (p.ty - p.y) * k) * 0.82
        p.x += p.vx
        p.y += p.vy
        ctx.globalAlpha = Math.min(1, (t - p.d) * 2.2)
        ctx.fillStyle = p.c
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fill()
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="intro-canvas" aria-hidden />
}

export function Intro({ onDone }: { onDone: () => void }) {
  const { tx } = useT()
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 1300)
    const t2 = setTimeout(() => setPhase(2), 1900)
    const t3 = setTimeout(onDone, DURATION)
    const skip = () => onDone()
    addEventListener('keydown', skip, { once: true })
    addEventListener('pointerdown', skip, { once: true })
    return () => {
      ;[t1, t2, t3].forEach(clearTimeout)
      removeEventListener('keydown', skip)
      removeEventListener('pointerdown', skip)
    }
  }, [onDone])
  return (
    <motion.div className="intro" role="presentation" initial={{ opacity: 1 }} exit={{ opacity: 0, filter: 'blur(10px)', scale: 1.02 }} transition={{ duration: 0.8 }}>
      <motion.div className="intro-layer" animate={{ opacity: phase >= 1 ? 0.12 : 1 }} transition={{ duration: 0.8 }}>
        <Particles gather />
      </motion.div>
      <motion.div className="intro-word" initial={{ opacity: 0 }} animate={phase >= 1 ? { opacity: 1 } : {}} transition={{ duration: 0.5 }}>
        {BRAND.name.split('').map((ch, i) => (
          <motion.span key={i} initial={{ opacity: 0, y: 8, filter: 'blur(8px)' }} animate={phase >= 1 ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}} transition={{ delay: i * 0.07, duration: 0.5 }}>
            {ch}
          </motion.span>
        ))}
        <i />
      </motion.div>
      <motion.p className="intro-sub" initial={{ opacity: 0, y: 6 }} animate={phase >= 2 ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5 }}>
        {tx('Finden · Fahren · Behalten', 'Find · Drive · Keep')}
      </motion.p>
    </motion.div>
  )
}

/** Hülle mit Ausblenden */
export function IntroGate() {
  const [show, setShow] = useState(shouldShowIntro)
  useEffect(() => {
    document.documentElement.classList.toggle('intro-on', show)
  }, [show])
  return <AnimatePresence>{show && <Intro key="intro" onDone={() => setShow(false)} />}</AnimatePresence>
}

// Erinnerung an die Sicherung: Die Daten liegen nur in diesem Browser. Erscheint, wenn es etwas zu sichern gibt,
// die letzte Sicherung älter als 30 Tage ist und zuletzt vor mehr als 7 Tagen erinnert wurde. Nie aufdringlich.
import { ShieldCheck, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useT } from '../i18n/i18n.ts'
import { saveBackup, setSettings, useStore } from '../store/store.ts'

const DAY = 86400e3
const age = (iso: string | undefined, now: number) => (iso ? (now - Date.parse(iso)) / DAY : Infinity)

export function BackupNudge() {
  const { tx } = useT()
  const n = useStore((s) => s.vehicles.length + s.passport.length + s.trips.length)
  const at = useStore((s) => s.settings.backupAt)
  const nag = useStore((s) => s.settings.backupNag)
  const [now, setNow] = useState(0)
  // erst nach einer Weile auf der Seite, nicht beim ersten Eindruck
  useEffect(() => {
    const t = setTimeout(() => setNow(Date.now()), 20000)
    return () => clearTimeout(t)
  }, [])
  const show = now > 0 && n >= 2 && age(at, now) > 30 && age(nag, now) > 7
  const later = () => setSettings({ backupNag: new Date().toISOString() })
  return (
    <AnimatePresence>
      {show && (
        <motion.aside className="nudge" role="status" initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: 16 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}>
          <ShieldCheck size={20} />
          <div>
            <b>{at ? tx('Zeit für eine neue Sicherung', 'Time for a new backup') : tx('Deine Garage liegt nur in diesem Browser', 'Your garage lives only in this browser')}</b>
            <p>{tx('Wer Browserdaten löscht, verliert sie. Eine Sicherungsdatei dauert eine Sekunde.', 'Clearing browser data deletes it. A backup file takes one second.')}</p>
          </div>
          <button className="btn small primary" onClick={saveBackup}>
            {tx('Jetzt sichern', 'Back up now')}
          </button>
          <button className="icon-btn" onClick={later} aria-label={tx('Später', 'Later')} title={tx('Später', 'Later')}>
            <X size={16} />
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

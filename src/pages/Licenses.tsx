// Lizenzen und Quellen an einer Stelle: Bildrechte, Bibliotheken und Datenquellen, direkt aus den Nachweisdateien
// im Repository (ASSET_LICENSES.md, THIRD_PARTY_NOTICES.md, DATA_SOURCES.md), damit Seite und Nachweis nie auseinanderlaufen.
import { Fragment, useState, type ReactNode } from 'react'
import assets from '../../ASSET_LICENSES.md?raw'
import notices from '../../THIRD_PARTY_NOTICES.md?raw'
import sources from '../../DATA_SOURCES.md?raw'
import { PageHead, img } from '../components/ui.tsx'
import { useT } from '../i18n/i18n.ts'

/** Inline-Markdown: Links, **fett**, `Code`, nackte URLs */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\[([^\]]+)\]\((https?:[^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|(https?:\/\/[^\s|)]+)/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1]) out.push(<a key={k++} href={m[2]} target="_blank" rel="noopener noreferrer">{m[1]}</a>)
    else if (m[3]) out.push(<b key={k++}>{m[3]}</b>)
    else if (m[4]) out.push(<code key={k++}>{m[4]}</code>)
    else if (m[5]) out.push(<a key={k++} href={m[5]} target="_blank" rel="noopener noreferrer">{m[5].replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}</a>)
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** einfaches Markdown (Überschriften, Absätze, Listen, Tabellen); die erste Überschrift entfällt */
function Markdown({ text }: { text: string }) {
  const lines = text.split('\n')
  const out: ReactNode[] = []
  let i = 0
  let k = 0
  let first = true
  while (i < lines.length) {
    const l = lines[i]
    if (/^#\s/.test(l)) {
      if (!first) out.push(<h2 key={k++}>{inline(l.slice(2))}</h2>)
      first = false
      i++
    } else if (/^##+\s/.test(l)) {
      out.push(<h3 key={k++}>{inline(l.replace(/^#+\s/, ''))}</h3>)
      i++
    } else if (/^\|/.test(l)) {
      const rows: string[][] = []
      while (i < lines.length && /^\|/.test(lines[i])) {
        if (!/^\|[\s|:-]+\|$/.test(lines[i])) rows.push(lines[i].replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
        i++
      }
      out.push(
        <div key={k++} className="lic-table">
          <table>
            <thead>
              <tr>{rows[0]?.map((c, j) => <th key={j}>{inline(c)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.slice(1).map((r, j) => (
                <tr key={j}>{r.map((c, n) => <td key={n}>{inline(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
    } else if (/^[-*]\s/.test(l)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s/.test(lines[i])) items.push(lines[i++].slice(2))
      out.push(<ul key={k++}>{items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ul>)
    } else if (l.trim()) {
      out.push(<p key={k++}>{inline(l)}</p>)
      i++
    } else i++
  }
  return <Fragment>{out}</Fragment>
}

export function Licenses() {
  const { tx } = useT()
  const tabs = [
    { id: 'img', label: tx('Fotos', 'Photos'), text: assets },
    { id: 'data', label: tx('Daten', 'Data'), text: sources },
    { id: 'code', label: tx('Bibliotheken', 'Libraries'), text: notices },
  ]
  const [tab, setTab] = useState('img')
  return (
    <>
      <PageHead
        compact
        eyebrow={tx('Lizenzen und Quellen', 'Licences and sources')}
        title={
          <>
            {tx('Woher alles ', 'Where everything ')}
            <em>{tx('kommt.', 'comes from.')}</em>
          </>
        }
        sub={tx('Jedes Foto, jede Zahl und jede Bibliothek mit Herkunft und Lizenz. Die Modellfotos sind zusätzlich direkt am Bild genannt.', 'Every photo, figure and library with source and licence. Model photos are also credited directly on the image.')}
        image={img('import-port')}
      />
      <section className="section narrow lic">
        <div className="seg" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <Markdown text={tabs.find((t) => t.id === tab)!.text} />
      </section>
    </>
  )
}

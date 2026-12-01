// Erzeugt beim Build für jede öffentliche Seite eine eigene index.html mit Titel, Beschreibung, Vorschaubild
// und kanonischer Adresse (Modelle, Straßen, Länder, Bereiche). Dazu sitemap.xml, robots.txt und 404.html.
// So findet Google jede Seite einzeln, geteilte Links zeigen eine Vorschau, und GitHub Pages antwortet mit 200.
// Private Seiten (eigene Garage, geteilte Links, Routen) laufen über 404.html und werden nicht indexiert.
import fs from 'node:fs'
import path from 'node:path'
import { BRAND } from '../src/config/brand.ts'
import { CLASSICS } from '../src/classics.ts'
import { COUNTRIES } from '../src/data/countries.ts'
import { ROADS } from '../src/data/roads.ts'
import models from '../src/data/models.json'

type Page = { path: string; title: string; desc: string; image?: string; index?: boolean }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const SITE = BRAND.url.endsWith('/') ? BRAND.url : BRAND.url + '/'

const SECTIONS: [string, string, string][] = [
  ['discover', 'Discover', 'Autos weltweit finden: Modellkatalog, Auktionshäuser, Import-Partner, Importrechner und Importregeln.'],
  ['discover/search', 'Fahrzeugsuche', 'Über 1.100 Modelle mit Filtern nach Marke, Herkunft, Klasse, Baujahr, Karosserie, Antrieb und Gewicht.'],
  ['discover/match', 'Autofinder', 'Welches Auto passt zu dir? Ein paar Fragen, dann passende Modelle mit Begründung.'],
  ['discover/auctions', 'Auktionshäuser', 'Verzeichnis der Auktionshäuser weltweit mit Suchlinks, ohne Ergebnisse oder Preise der Häuser.'],
  ['discover/partners', 'Import-Partner', 'Agenten, Importeure und Speditionen nach Herkunft und Leistung, nur mit veröffentlichten Preisen.'],
  ['discover/calculator', 'Importrechner', 'Was ein Auto aus Japan, den USA, Großbritannien oder Australien bis vor die Tür kostet: Fracht, Zoll, Steuer, Zulassung.'],
  ['discover/journey', 'Import-Journey', 'Neun Schritte, die jeder Fahrzeugimport durchläuft, zum Abhaken.'],
  ['discover/rules', 'Importregeln', 'Zoll, Steuer und Zulassung für importierte Autos nach Ziel- und Herkunftsland, mit amtlichen Quellen.'],
  ['discover/service', 'Service', 'Hilfe beim Import: Anfrage mit allen Eckdaten, ohne Konto.'],
  ['discover/compare', 'Modellvergleich', 'Bis zu drei Modelle nebeneinander: Bauzeit, Motoren, Hubraum, Gewicht und Maße.'],
  ['drive', 'Drive', 'Große Straßen der Welt, Roadtrip-Planer mit GPX, Automotive Atlas, Events und Mietwagen.'],
  ['drive/roads', 'Traumstraßen', 'Passstraßen, Küstenstraßen und Rennstrecken der Welt mit 3D-Karte, Höhenprofil und Fakten.'],
  ['drive/builder', 'Roadtrip-Builder', 'Roadtrips planen mit Etappen, Tankstopps und GPX-Export, passend zum eigenen Auto.'],
  ['drive/atlas', 'Automotive Atlas', 'Autoländer der Welt: Szene, Regeln, Straßen und Märkte.'],
  ['drive/events', 'Events', 'Automessen, Klassik-Rallyes und Rennen weltweit, jeder Termin mit Quelle.'],
  ['drive/rent', 'Sportwagen mieten', 'Sportwagen und JDM-Klassiker mieten, nur Anbieter mit öffentlichen Preisen.'],
  ['own', 'Own', 'Die eigene Garage: Unterhalt, Umbauten, Werkstätten, Wartung und ein Passport für die Geschichte des Autos.'],
  ['own/garage', 'Garage', 'Alle Autos an einem Ort, vom Traum über den Import bis zum Verkauf. Daten bleiben auf deinem Gerät.'],
  ['own/simulator', 'Unterhalt und Vergleich', 'Was ein Auto über die Haltedauer kostet, bis zu drei Autos im Vergleich.'],
  ['own/build', 'Build Studio', 'Umbauten planen mit Budget und Status.'],
  ['own/parts', 'Werkstätten', 'Werkstätten in deiner Nähe, passend zu Marke und Alter des Autos, aus OpenStreetMap.'],
  ['own/maintenance', 'Wartungsplaner', 'Wartung nach Zeit und Kilometern mit Kalender-Export.'],
  ['own/passport', 'Automotive Passport', 'Die Geschichte deines Autos als Zeitleiste und Fahrzeugmappe (PDF).'],
  ['data', 'Meine Daten', 'Sicherung, Import und Löschen deiner Daten. Alles bleibt auf deinem Gerät.'],
  ['privacy', 'Datenschutz', 'Datenschutzerklärung.'],
  ['licenses', 'Lizenzen und Quellen', 'Herkunft und Lizenz aller Fotos, Karten und Daten.'],
]

export function seoPages(): Page[] {
  const pages: Page[] = [{ path: '', title: `${BRAND.name} · ${BRAND.claim}`, desc: BRAND.description.de, image: 'images/roads/stelvio.webp' }]
  for (const [p, t, d] of SECTIONS) pages.push({ path: p, title: `${t} · ${BRAND.name}`, desc: d })
  pages.push({ path: 'imprint', title: `Impressum · ${BRAND.name}`, desc: 'Impressum.', index: false })
  const photo = (id: string) => (fs.existsSync(`public/images/m/${id}-0.webp`) ? `images/m/${id}-0.webp` : undefined)
  for (const m of models as { id: string; n: string; y0?: number; y1?: number }[]) {
    const yrs = m.y0 ? ` (${m.y0}${m.y1 && m.y1 !== m.y0 ? '–' + m.y1 : m.y1 ? '' : '–heute'})` : ''
    pages.push({ path: `discover/models/${m.id}`, title: `${m.n}${yrs} · ${BRAND.name}`, desc: `${m.n}${yrs}: Fotos, technische Daten, Angebote weltweit und was er bis vor deine Tür kostet.`, image: photo(m.id) })
  }
  for (const c of CLASSICS) {
    const id = 'c-' + c.id
    pages.push({ path: `discover/models/${id}`, title: `${c.name} (${c.chassis}) · ${BRAND.name}`, desc: `${c.name} ${c.chassis} (${c.from}–${c.to}): ${c.why}`, image: photo(id) })
  }
  for (const r of ROADS) {
    const img = fs.existsSync(`public/images/roads/${r.id}.webp`) ? `images/roads/${r.id}.webp` : undefined
    pages.push({ path: `drive/roads/${r.id}`, title: `${r.name} · ${BRAND.name}`, desc: `${r.name} (${r.region}): Route auf der 3D-Karte, Höhenprofil, Fakten und Roadtrip-Plan.`, image: img })
  }
  for (const c of COUNTRIES) pages.push({ path: `drive/atlas/${c.id}`, title: `${c.name.de} · Automotive Atlas · ${BRAND.name}`, desc: `Autoland ${c.name.de}: Szene, Regeln, Straßen und Märkte.` })
  return pages
}

function render(html: string, p: Page, base: string): string {
  const url = SITE + p.path + (p.path ? '/' : '')
  const img = SITE + (p.image ?? 'images/roads/stelvio.webp')
  const head = [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.desc)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(BRAND.name)}" />`,
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.desc)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    p.index === false ? `<meta name="robots" content="noindex" />` : '',
  ].join('\n    ')
  return html
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript><h1>${esc(p.title)}</h1><p>${esc(p.desc)}</p><p><a href="${base}">${esc(BRAND.name)}</a> braucht JavaScript.</p></noscript>`)
}

/** schreibt alle Seiten nach outDir (nach dem Build) */
export function writeSeoPages(outDir: string, base: string) {
  const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')
  const pages = seoPages()
  for (const p of pages) {
    const dir = path.join(outDir, p.path)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'index.html'), render(html, p, base))
  }
  // alles andere (eigene Garage, geteilte Links …): App startet trotzdem, aber ohne Indexierung
  fs.writeFileSync(path.join(outDir, '404.html'), render(html, { path: '', title: BRAND.name, desc: BRAND.description.de, index: false }, base))
  const today = new Date().toISOString().slice(0, 10)
  const urls = pages.filter((p) => p.index !== false).map((p) => `  <url><loc>${esc(SITE + p.path + (p.path ? '/' : ''))}</loc><lastmod>${today}</lastmod></url>`)
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
  fs.writeFileSync(path.join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`)
  return pages.length
}

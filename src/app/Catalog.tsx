import { useLanguage } from './LanguageProvider'
import { useState } from 'react'
import { Icon } from './icons'
import { activeCategories, findTools, popularIds, tools, toolsById } from '../tools/registry'
import { categories } from '../tools/manifests'
import type { Category, Tool } from '../engine/types'
import type { Settings } from './state'

export type FavoriteProps = { favorites: string[]; toggleFavorite: (id: string) => void }

export function catalogRoute(query: string) {
  return query.trim() ? `tools?${new URLSearchParams({ q: query.trim() })}` : 'tools'
}

export function ToolCard({ tool, favorites, toggleFavorite }: { tool: Tool } & FavoriteProps) {
  const { t, name } = useLanguage()
  const starred = favorites.includes(tool.id)
  return <article className="tool-card">
    <a href={`#/tool/${tool.id}`} className="tool-card-link">
      <span className={`tool-icon tone-${tool.category}`}><Icon name={tool.icon} size={21} /></span>
      <h3>{name(tool)}</h3>
      <p>{t(tool.description)}</p>
      <div className="card-details">
        <span className="card-format">{tool.inputFormats.map(format => t(format)).join(' / ')} <Icon name="arrow" size={13} /> {tool.outputFormats.map(format => t(format)).join(' / ')}</span>
        <span className="card-category">{t(categories[tool.category].name)} · {t(tool.status)}<Icon name="external" size={15} /></span>
      </div>
    </a>
    <button className={`icon-button card-star ${starred ? 'starred' : ''}`} onClick={() => toggleFavorite(tool.id)} aria-pressed={starred} aria-label={t('Favorite {tool}', { tool: name(tool) })}><Icon name="star" size={17} /></button>
  </article>
}

function ToolGrid({ entries, ...favorite }: { entries: Tool[] } & FavoriteProps) {
  return <div className="tool-grid">{entries.map(tool => <ToolCard key={tool.id} tool={tool} {...favorite} />)}</div>
}

export function Home(props: FavoriteProps) {
  const { t, count, name } = useLanguage()
  const popular = popularIds.flatMap(id => toolsById.get(id) ?? []).slice(0, 4)
  const [query, setQuery] = useState('')
  return <>
    <section className="home-discovery" aria-label={t('Find a tool')}>
      <form onSubmit={event => { event.preventDefault(); window.location.hash = `/${catalogRoute(query)}` }}>
        <label className="search-field"><Icon name="search" size={20} /><input type="search" aria-label={t('Find a tool')} placeholder={t('Search tools by task or format…')} value={query} onChange={event => setQuery(event.target.value)} /></label>
        <button type="submit" className="button primary">{t('Search')}</button>
      </form>
      <nav className="home-task-links" aria-label={t('Common tasks')}>
        {popular.map(tool => <a href={`#/tool/${tool.id}`} className="button secondary" key={tool.id}><Icon name={tool.icon} size={17} /> {name(tool)}</a>)}
      </nav>
    </section>
    <section className="hero" aria-labelledby="home-title">
      <div className="hero-art" aria-hidden="true"><img src={`${import.meta.env.BASE_URL}assets/toolkit.webp`} alt="" width="800" height="600" fetchPriority="high" /></div>
      <div className="hero-content">
        <span className="hero-eyebrow"><span /> {t('FREE & OPEN SOURCE')}</span>
        <h1 id="home-title">{t('Everything you need.')}<br /><em>{t('Nothing to pay.')}</em></h1>
        <p>{t('Your everyday tools for files, images, documents and more. All in one workspace, right in your browser.')}</p>
        <div className="hero-actions"><a href="#/tools" className="button primary">{t('Explore tools')} <Icon name="arrow" size={17} /></a><a href="#/privacy" className="button secondary"><Icon name="shield" size={17} /> {t('Privacy Center')}</a></div>
      </div>
    </section>
    <section className="trust-strip" aria-label="Utility404 principles">
      <span><Icon name="lock" size={17} /> {t('Local processing')}</span>
      <span><Icon name="check" size={17} /> {t('Offline app')}</span>
      <span><Icon name="shield" size={17} /> {t('No sign-up required')}</span>
      <span className="trust-count">{count(tools.length)}</span>
    </section>
    <section className="section" aria-labelledby="popular-heading">
      <div className="section-heading"><div><h2 id="popular-heading">{t('Popular tools')}</h2></div><a href="#/tools" className="text-link">{t('View all tools')} <Icon name="arrow" size={16} /></a></div>
      <ToolGrid entries={popular} {...props} />
    </section>
    <section className="section" aria-labelledby="category-heading">
      <div className="section-heading"><div><h2 id="category-heading">{t('Browse by category')}</h2></div></div>
      <div className="category-grid">{activeCategories.map(key => {
        const category = categories[key]
        return <a key={key} href={`#/category/${key}`} className="category-card">
          <span className={`tool-icon tone-${key}`}><Icon name={category.icon} /></span>
          <span><strong>{t(category.name)}</strong><small>{count(tools.filter(tool => tool.category === key).length)}</small></span>
          <Icon name="chevron" size={17} />
        </a>
      })}</div>
    </section>
  </>
}

export function Empty({ icon, title, text, action }: { icon: string; title: string; text: string; action?: React.ReactNode }) {
  return <div className="empty panel"><span className="tool-icon"><Icon name={icon} /></span><h2>{title}</h2><p>{text}</p>{action}</div>
}

export function Catalog({ category, view = 'tools', settings, initialQuery = '', ...favorite }: { category?: Category; view?: 'tools' | 'favorites' | 'recent'; settings: Settings; initialQuery?: string } & FavoriteProps) {
  const { t, names, count } = useLanguage()
  const [query, setQuery] = useState(initialQuery)
  const title = category ? categories[category].name : view === 'favorites' ? 'Favorites' : view === 'recent' ? 'Recently used' : 'All tools'
  const description = category ? categories[category].description : view === 'favorites' ? 'Your starred tools, ready to use.' : view === 'recent' ? 'Pick up with a tool you opened recently.' : 'Find a utility for your next task.'
  const matching = findTools(query, category, names)
  const ids = view === 'favorites' ? settings.favorites : settings.recent
  const entries = view === 'tools' ? matching : ids.flatMap(id => matching.find(tool => tool.id === id) ?? [])
  return <>
    <div className="page-heading"><h1>{t(title)}</h1><p>{t(description)}</p></div>
    {(view === 'tools' || ids.length > 0) && <label className="search-field catalog-search"><Icon name="search" size={18} /><input type="search" aria-label={t('Search this catalog')} placeholder={t('Filter tools…')} value={query} onChange={event => setQuery(event.target.value)} /></label>}
    {view === 'tools' && <nav className="chips" aria-label={t('Filter by category')}><a href="#/tools" aria-current={!category ? 'page' : undefined}>{t('All tools')}</a>{activeCategories.map(key => <a key={key} href={`#/category/${key}`} aria-current={key === category ? 'page' : undefined}>{t(categories[key].name)}</a>)}</nav>}
    {entries.length > 0 ? <><p className="result-count" role="status">{count(entries.length)}</p><ToolGrid entries={entries} {...favorite} /></> :
      <Empty icon={view === 'favorites' ? 'star' : view === 'recent' ? 'clock' : 'search'} title={t(query ? 'No matching tools' : view === 'favorites' ? 'No favorites yet' : 'No recent tools')}
        text={t(query ? 'Try a different name or keyword.' : view === 'favorites' ? 'Use the star on any tool to save it here.' : 'Tools appear here after you open them.')}
        action={query ? <button className="button secondary" onClick={() => setQuery('')}>{t('Clear search')} <Icon name="close" size={16} /></button> : <a className="button secondary" href="#/tools">{t('Browse all tools')} <Icon name="arrow" size={16} /></a>} />}
  </>
}

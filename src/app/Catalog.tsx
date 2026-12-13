import { useLanguage } from './LanguageProvider'
import { useState, useRef } from 'react'
import { Icon, Sprite, ToolIcon, type ControlIcon } from './icons'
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
  return (
    <article className="tool-card">
      <a href={`#/tool/${tool.id}`} className="tool-card-link">
        <ToolIcon id={tool.id} />
        <h2>{name(tool)}</h2>
        <p>{t(tool.description)}</p>
        <div className="card-details">
          <span className="card-format">
            {tool.inputFormats.map((format) => t(format)).join(' / ')} <Icon name="arrow" size={13} />{' '}
            {tool.outputFormats.map((format) => t(format)).join(' / ')}
          </span>
          <span className="card-category">
            {t(categories[tool.category].name)} · {t(tool.status)}
            <Icon name="external" size={15} />
          </span>
        </div>
      </a>
      <button
        className={`icon-button card-star ${starred ? 'starred' : ''}`}
        onClick={() => toggleFavorite(tool.id)}
        aria-pressed={starred}
        aria-label={t('Favorite {tool}', { tool: name(tool) })}
      >
        <Icon name="star" size={17} />
      </button>
    </article>
  )
}

function ToolGrid({ entries, ...favorite }: { entries: Tool[] } & FavoriteProps) {
  return (
    <div className="tool-grid">
      {entries.map((tool) => (
        <ToolCard key={tool.id} tool={tool} {...favorite} />
      ))}
    </div>
  )
}

const summaries: Record<string, string> = {
  'merge-pdf': 'Combine documents into one PDF.',
  'image-compress': 'Shrink image files.',
  'json-formatter': 'Format and indent JSON data.',
  'word-counter': 'Count words, characters and lines.',
  'zip-create': 'Bundle files into a ZIP archive.',
  'qr-generator': 'Turn text or a link into a QR code.',
  'password-generator': 'Create a random password.',
  'video-frame': 'Save a video frame as PNG.',
}
const popular = popularIds.flatMap((id) => toolsById.get(id) ?? [])

function Shortcuts({ entries, favorites, toggleFavorite }: { entries: Tool[] } & FavoriteProps) {
  const { t, name } = useLanguage()
  return (
    <div className="shortcut-grid">
      {entries.map((tool) => {
        const starred = favorites.includes(tool.id)
        return (
          <div className="shortcut" key={tool.id}>
            <a href={`#/tool/${tool.id}`} aria-label={name(tool)}>
              <ToolIcon id={tool.id} size={44} />
              <h3>{name(tool)}</h3>
              <p>{t(summaries[tool.id])}</p>
            </a>
            <button
              className={`icon-button card-star ${starred ? 'starred' : ''}`}
              onClick={() => toggleFavorite(tool.id)}
              aria-pressed={starred}
              aria-label={t('Favorite {tool}', { tool: name(tool) })}
            >
              <Icon name="star" size={18} />
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function Home(props: FavoriteProps) {
  const { t, count, names } = useLanguage()
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const matches = query.trim() ? findTools(query, undefined, names) : null
  return (
    <>
      <section className="hero home-discovery" aria-labelledby="home-title">
        <div className="hero-content">
          <h1 id="home-title">
            {t('Everything you need.')}
            <br />
            <em>{t('Nothing to pay.')}</em>
          </h1>
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              window.location.hash = `/${catalogRoute(query)}`
            }}
          >
            <label className="search-field">
              <Icon name="search" size={21} />
              <input
                type="search"
                ref={input}
                aria-label={t('Find a tool')}
                placeholder={t('Search {count} tools…', { count: tools.length })}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <button type="submit" aria-label={t('Search')} className="button primary">
              <Icon name="arrow" size={20} />
            </button>
          </form>
        </div>
      </section>
      {matches ? (
        <section className="section" aria-labelledby="matches">
          <div className="section-heading">
            <h2 id="matches">
              {t('Search results')} <small role="status">{count(matches.length)}</small>
            </h2>
            <a className="text-link" href={`#/${catalogRoute(query)}`}>
              {t('View all')} <Icon name="arrow" size={16} />
            </a>
          </div>
          {matches.length ? (
            <ToolGrid entries={matches.slice(0, 8)} {...props} />
          ) : (
            <Empty
              icon="search"
              title={t('No matching tools')}
              text={t('Try a different name or keyword.')}
              action={
                <button
                  className="button secondary"
                  onClick={() => {
                    setQuery('')
                    input.current?.focus()
                  }}
                >
                  {t('Clear search')}
                </button>
              }
            />
          )}
        </section>
      ) : (
        <section className="section" aria-labelledby="popular-heading">
          <div className="section-heading">
            <h2 id="popular-heading">{t('Popular tools')}</h2>
            <a href="#/tools" className="text-link">
              {t('View all tools')} <Icon name="arrow" size={16} />
            </a>
          </div>
          <nav className="home-task-links" aria-label={t('Common tasks')}>
            <Shortcuts entries={popular.slice(0, 4)} {...props} />
          </nav>
          <Shortcuts entries={popular.slice(4)} {...props} />
        </section>
      )}
      <section className="section" aria-labelledby="category-heading">
        <div className="section-heading">
          <h2 id="category-heading">{t('Browse by category')}</h2>
        </div>
        <div className="category-grid">
          {activeCategories.map((key) => {
            const category = categories[key]
            return (
              <a key={key} href={`#/category/${key}`} className="category-card">
                <Sprite id={key} size={30} />
                <span>
                  <strong>{t(category.name)}</strong>
                  <small>{count(tools.filter((tool) => tool.category === key).length)}</small>
                </span>
                <Icon name="chevron" size={17} />
              </a>
            )
          })}
        </div>
      </section>
    </>
  )
}
export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: ControlIcon
  title: string
  text: string
  action?: React.ReactNode
}) {
  return (
    <div className="empty panel">
      <span className="tool-icon">
        <Icon name={icon} />
      </span>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  )
}

export function Catalog({
  category,
  view = 'tools',
  settings,
  initialQuery = '',
  ...favorite
}: {
  category?: Category
  view?: 'tools' | 'favorites' | 'recent'
  settings: Settings
  initialQuery?: string
} & FavoriteProps) {
  const { t, names, count } = useLanguage()
  const [query, setQuery] = useState(initialQuery)
  const filter = useRef<HTMLInputElement>(null)
  const suffix = query.trim() ? '?' + new URLSearchParams({ q: query.trim() }) : ''
  const title = category
    ? categories[category].name
    : view === 'favorites'
      ? 'Favorites'
      : view === 'recent'
        ? 'Recently used'
        : 'All tools'
  const description = category
    ? categories[category].description
    : view === 'favorites'
      ? 'Your starred tools, ready to use.'
      : view === 'recent'
        ? 'Pick up with a tool you opened recently.'
        : 'Find a utility for your next task.'
  const matching = findTools(query, category, names)
  const ids = view === 'favorites' ? settings.favorites : settings.recent
  const entries =
    view === 'tools' ? matching : ids.flatMap((id) => matching.find((tool) => tool.id === id) ?? [])
  return (
    <>
      <div className="page-heading">
        <h1>{t(title)}</h1>
        <p>{t(description)}</p>
      </div>
      {(view === 'tools' || ids.length > 0) && (
        <label className="search-field catalog-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            ref={filter}
            aria-label={t('Search this catalog')}
            placeholder={t('Filter tools…')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      )}
      {view === 'tools' && (
        <nav className="chips catalog-filters" aria-label={t('Filter by category')}>
          <a href={`#/tools${suffix}`} aria-current={!category ? 'page' : undefined}>
            {t('All tools')}
          </a>
          {activeCategories.map((key) => (
            <a
              key={key}
              href={`#/category/${key}${suffix}`}
              aria-current={key === category ? 'page' : undefined}
            >
              {t(categories[key].name)}
            </a>
          ))}
        </nav>
      )}
      {entries.length > 0 ? (
        <>
          <p className="result-count" role="status">
            {count(entries.length)}
          </p>
          <ToolGrid entries={entries} {...favorite} />
        </>
      ) : (
        <Empty
          icon={view === 'favorites' ? 'star' : view === 'recent' ? 'clock' : 'search'}
          title={t(
            query ? 'No matching tools' : view === 'favorites' ? 'No favorites yet' : 'No recent tools',
          )}
          text={t(
            query
              ? 'Try a different name or keyword.'
              : view === 'favorites'
                ? 'Use the star on any tool to save it here.'
                : 'Tools appear here after you open them.',
          )}
          action={
            query ? (
              <button
                className="button secondary"
                onClick={() => {
                  setQuery('')
                  filter.current?.focus()
                }}
              >
                {t('Clear search')} <Icon name="close" size={16} />
              </button>
            ) : (
              <a className="button secondary" href="#/tools">
                {t('Browse all tools')} <Icon name="arrow" size={16} />
              </a>
            )
          }
        />
      )}
    </>
  )
}

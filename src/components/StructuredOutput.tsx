import { useState } from 'react'
import type { JsonNode } from '../engine/types'
import DOMPurify from 'dompurify'

function Node({ name, data, root = false }: { name: string; data: JsonNode; root?: boolean }) {
  const [expanded, setExpanded] = useState(root)
  const [visible, setVisible] = useState(75)
  if ('value' in data)
    return (
      <li className="tree-leaf">
        <strong>{name}</strong>
        <code>{data.value}</code>
      </li>
    )
  return (
    <li>
      <div className="tree-branch">
        <button
          type="button"
          className="quiet-button"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? '▾' : '▸'} {name}
        </button>
        <span>
          {data.type === 'object' ? '{}' : '[]'} {data.children.length}
        </span>
      </div>
      {expanded && (
        <ul>
          {data.children.slice(0, visible).map(([label, child], index) => (
            <Node key={index} name={label} data={child} />
          ))}
        </ul>
      )}
      {expanded && visible < data.children.length && (
        <button className="button secondary tree-more" onClick={() => setVisible((value) => value + 75)}>
          Show more items
        </button>
      )}
    </li>
  )
}

export default function StructuredOutput({ tree, markup }: { tree?: JsonNode; markup?: string }) {
  if (tree)
    return (
      <ul aria-label="JSON tree" className="json-tree">
        <Node name="Root" data={tree} root />
      </ul>
    )
  if (markup === undefined) return null
  const html = DOMPurify.sanitize(markup, {
    ALLOWED_TAGS: [
      'p',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'strong',
      'em',
      'del',
      'blockquote',
      'pre',
      'code',
      'ul',
      'ol',
      'li',
      'hr',
      'br',
      'table',
      'tbody',
      'thead',
      'tr',
      'th',
      'td',
    ],
    ALLOWED_ATTR: ['start'],
    ALLOW_DATA_ATTR: false,
  })
  return (
    <div
      className="markdown-preview"
      aria-label="Markdown preview"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

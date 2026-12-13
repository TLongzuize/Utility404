// Keep small controls inline so primary actions paint even before the sprite loads.
const arrow = 'M1 7h10V5H9V3h2v2h2v1h2v4h-2v1h-2v2H9v-2h2V9H1z'
const circle =
  'M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2zM5 3v1H4v1H3v6h1v1h1v1h6v-1h1v-1h1V5h-1V4h-1V3z'
const paths = {
  arrow,
  down: arrow,
  up: arrow,
  chevron: 'M5 2h2v2h2v2h2v4H9v2H7v2H5v-3h2V9h2V7H7V5H5z',
  external: 'M5 2h9v9h-2V6h-1v2H9v2H7v2H5v2H2v-3h2V9h2V7h2V5h2V4H5z',
  menu: 'M1 2h14v2H1zM1 7h14v2H1zM1 12h14v2H1z',
  sidebar: 'M1 1h14v14H1zM3 3v10h2V3zM7 3v10h6V3z',
  search:
    'M4 1h5v1h2v2h1v5h-1v1h1v1h2v2h1v2h-2v-1h-2v-2h-1v-1H9v1H4v-1H2V9H1V4h1V2h2zM4 3v1H3v5h1v1h5V9h1V4H9V3z',
  info: circle + 'M7 4h2v2H7zM7 7h2v5H7z',
  clock: circle + 'M7 4h2v4h2v2H7z',
  compass: circle + 'M9 5h2v2h-1v2H8v1H7v1H5V9h1V7h2V6h1z',
  globe: circle + 'M3 7h10v2H3zM6 3h1v4H5V5h1zM9 3h1v2h1v2H9zM5 9h2v4H6v-2H5zM9 9h2v2h-1v2H9z',
  moon: 'M5 1h5v2H8v4h1v1h1v1h5v2h-1v2h-2v1h-2v1H5v-1H3v-2H2v-2H1V5h1V3h2V2h1z',
  sun: 'M7 0h2v3H7zM7 13h2v3H7zM0 7h3v2H0zM13 7h3v2h-3zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2zM6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z',
  star: 'M7 0h2v2h1v3h6v2h-1v1h-1v1h-2v3h1v3h-3v-1H9v-1H7v1H6v1H3v-3h1V9H2V8H1V7H0V5h6V2h1zM8 4v2h1v1h3v1h-2v4H9v-1H7v1H6V8H4V7h3V6h1z',
  plus: 'M7 1h2v6h6v2H9v6H7V9H1V7h6z',
  check: 'M1 7h2v2h2v1h1V9h2V7h2V5h2V3h3v3h-2v2h-2v2H9v2H7v2H4v-2H3v-1H1z',
  close:
    'M2 2h2v1h1v1h1v1h1v1h2V5h1V4h1V3h1V2h2v2h-1v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1H9v-1H7v1H6v1H5v1H4v1H2v-2h1v-1h1v-1h1V9h1V7H5V6H4V5H3V4H2z',
  grid: 'M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z',
  file: 'M3 0h7v2h2v2h2v12H3zM5 2v12h7V6H9V2z',
  archive: 'M1 1h14v5h-1v9H2V6H1zM3 3v1h10V3zM4 6v7h8V6zM6 7h4v2H6z',
  workspace: 'M1 2h6v2h8v10H1zM3 6v6h10V6z',
  workflow: 'M1 1h7v2h5v6h2v6H9V9h2V5H8v3H1zM3 3v3h3V3zM11 11v2h2v-2z',
  lock: 'M6 1h4v1h2v4h2v9H2V6h2V2h2zM6 3v3h4V3zM7 9v3h2V9z',
  shield: 'M6 0h4v1h3v1h2v8h-2v2h-2v2H9v2H7v-2H5v-2H3v-2H1V2h2V1h3zM6 3H3v6h2v2h2v1h2v-1h2V9h2V3h-3V2H6z',
  image: 'M1 1h14v14H1zM3 3v9h1v-2h2V8h2v2h1V7h2V6h2V3zM4 4h2v2H4z',
  upload: 'M7 1h2v2h2v2h2v2h-3V6H9v5H7V6H6v1H3V5h2V3h2zM1 11h2v2h10v-2h2v4H1z',
  download: 'M7 1h2v6h1V6h3v2h-2v2H9v2H7v-2H5V8H3V6h3v1h1zM1 11h2v2h10v-2h2v4H1z',
  copy: 'M1 1h10v2H3v8H1zM5 5h10v10H5zM7 7v6h6V7z',
  trash: 'M5 1h6v2h4v2H1V3h4zM3 6h10v9H3zM5 7v6h2V7zM9 7v6h2V7z',
  settings: 'M6 0h4v2h2V1h2v5h2v4h-2v5h-2v-1h-2v2H6v-2H4v1H2v-5H0V6h2V1h2v1h2zM6 5v1H5v4h1v1h4v-1h1V6h-1V5z',
  offline:
    'M1 2h2v2h2v2h2v2h2v2h2v2h2v2h2v2h-4v-2H9v-2H7v-2H5V8H3V6H1zM6 2h6v1h2v1h2v2h-3V5h-2V4H6zM0 8h3v2H0zM7 13h2v2H7z',
  command:
    'M1 1h6v4h2V1h6v6h-4v2h4v6H9v-4H7v4H1V9h4V7H1zM3 3h2v2H3zM11 3h2v2h-2zM7 7h2v2H7zM3 11h2v2H3zM11 11h2v2h-2z',
}
export type ControlIcon = keyof typeof paths
export function Icon({ name, size = 20 }: { name: ControlIcon; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      fill="currentColor"
      fillRule="evenodd"
    >
      <path
        transform={name === 'up' ? 'rotate(-90 8 8)' : name === 'down' ? 'rotate(90 8 8)' : undefined}
        d={paths[name]}
      />
    </svg>
  )
}

export function Sprite({ id, size = 24 }: { id: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="sprite"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
    >
      <use href={`${import.meta.env.BASE_URL}assets/sprites.svg#${id}`} />
    </svg>
  )
}

export function ToolIcon({ id, size = 36 }: { id: string; size?: number }) {
  return <Sprite id={`tool-${id}`} size={size} />
}

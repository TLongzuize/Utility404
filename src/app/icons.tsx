import {
  Archive, Globe, House, PanelLeft, ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, AudioLines, Binary, Braces, Calculator,
  CaseSensitive, Check, ChevronDown, ChevronRight, Clock3, Code2, Command, Compass, Ellipsis, File, Files, FileText,
  FolderOpen, Grid2X2, Image, Info, LayoutGrid, Link2, List, LockKeyhole, Menu, Moon, Palette, Plus, Search, Settings,
  ShieldCheck, Sparkles, Star, Sun, Timer, Trash2, Type, Upload, Video, WifiOff, Workflow, X, Copy,
} from 'lucide-react'

const icons = {
  home: House, globe: Globe, sidebar: PanelLeft, archive: Archive, down: ArrowDown, download: ArrowDownToLine, back: ArrowLeft, arrow: ArrowRight, up: ArrowUp, external: ArrowUpRight,
  audio: AudioLines, binary: Binary, braces: Braces, calculator: Calculator, case: CaseSensitive, check: Check, chevronDown: ChevronDown,
  chevron: ChevronRight, clock: Clock3, code: Code2, command: Command, compass: Compass, more: Ellipsis, file: File, files: Files,
  pdf: FileText, workspace: FolderOpen, grid: Grid2X2, image: Image, info: Info, dashboard: LayoutGrid, link: Link2, list: List,
  lock: LockKeyhole, menu: Menu, moon: Moon, design: Palette, plus: Plus, search: Search, settings: Settings, shield: ShieldCheck,
  sparkles: Sparkles, star: Star, sun: Sun, sort: Timer, trash: Trash2, text: Type, upload: Upload, video: Video, offline: WifiOff,
  workflow: Workflow, close: X, copy: Copy,
}

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const Glyph = icons[name as keyof typeof icons] ?? File
  return <Glyph size={size} strokeWidth={1.8} aria-hidden="true" />
}

export function Sprite({ category }: { category: string }) {
  return <svg aria-hidden="true" className="sprite" width="44" height="44" viewBox="0 0 24 24" shapeRendering="crispEdges">
    <use href={`${import.meta.env.BASE_URL}assets/sprites.svg#${category}`} />
  </svg>
}

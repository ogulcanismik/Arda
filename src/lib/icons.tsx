import {
  BookOpen,
  Brain,
  Church,
  Compass,
  Drama,
  Feather,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Library,
  MapPin,
  Mic,
  Palette,
  Piano,
  PenLine,
  Quote,
  ScrollText,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { renderToStaticMarkup } from 'react-dom/server'

export const ICON_OPTIONS: { name: string; icon: LucideIcon }[] = [
  { name: 'BookOpen', icon: BookOpen },
  { name: 'Palette', icon: Palette },
  { name: 'Piano', icon: Piano },
  { name: 'Brain', icon: Brain },
  { name: 'Feather', icon: Feather },
  { name: 'ScrollText', icon: ScrollText },
  { name: 'Landmark', icon: Landmark },
  { name: 'Compass', icon: Compass },
  { name: 'FlaskConical', icon: FlaskConical },
  { name: 'Globe', icon: Globe },
  { name: 'GraduationCap', icon: GraduationCap },
  { name: 'Library', icon: Library },
  { name: 'Mic', icon: Mic },
  { name: 'PenLine', icon: PenLine },
  { name: 'Sparkles', icon: Sparkles },
  { name: 'Drama', icon: Drama },
  { name: 'Users', icon: Users },
  { name: 'Church', icon: Church },
  { name: 'Quote', icon: Quote },
  { name: 'MapPin', icon: MapPin },
]

export const COLOR_SWATCHES = [
  '#b45309',
  '#be123c',
  '#6d28d9',
  '#0369a1',
  '#0f766e',
  '#1d4ed8',
  '#a16207',
  '#44403c',
]

export function getCategoryIcon(name: string): LucideIcon {
  return ICON_OPTIONS.find((option) => option.name === name)?.icon ?? BookOpen
}

export function figurePinHtml(iconName: string, color: string, selected: boolean, compact = false): string {
  const Icon = getCategoryIcon(iconName)
  const size = compact ? 22 : selected ? 40 : 32
  const svg = renderToStaticMarkup(
    <Icon size={compact ? 12 : 16} color="#fffaf3" strokeWidth={2.25} absoluteStrokeWidth />,
  )
  const ring = selected
    ? `box-shadow:0 0 0 3px #fffaf3, 0 0 0 6px ${color}`
    : compact
      ? 'box-shadow:0 2px 6px rgba(28,25,23,0.22)'
      : 'box-shadow:0 6px 14px rgba(28,25,23,0.28)'
  return `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${color};display:grid;place-items:center;${ring}">${svg}</div>`
}

export function workPinHtml(): string {
  return `<div class="work-pin" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="#b45309" stroke="#fffaf3" stroke-width="1.2"><path d="M12 2.6l2.5 5.4 5.9.7-4.4 4 1.2 5.8L12 15.8 6.8 18.5l1.2-5.8-4.4-4 5.9-.7L12 2.6z"/></svg></div>`
}

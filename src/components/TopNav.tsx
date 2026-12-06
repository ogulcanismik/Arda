import { Compass } from 'lucide-react'
import { useFigures } from '../context/FiguresContext.tsx'
import type { TabId } from '../types.ts'

const TABS: { id: TabId; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'manage', label: 'Manage' },
]

export function TopNav() {
  const { tab, setTab } = useFigures()

  return (
    <header className="flex h-14 min-w-0 shrink-0 items-center justify-between gap-3 border-b border-stone-200/80 bg-white/85 px-4 backdrop-blur">
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-teal-800 text-[#fffaf3]">
          <Compass size={16} aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="font-serif text-lg text-stone-900">Arda</p>
          <p className="text-[11px] tracking-wide text-stone-500">Lives & works</p>
        </div>
      </div>
      <nav className="flex rounded-full bg-stone-100 p-1 text-sm" aria-label="Sections">
        {TABS.map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setTab(item.id)}
              className={`rounded-full px-3 py-1.5 font-medium transition ${
                active ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </nav>
    </header>
  )
}

import { ExploreView } from './components/explore/ExploreView.tsx'
import { ManageView } from './components/manage/ManageView.tsx'
import { TopNav } from './components/TopNav.tsx'
import { useFigures } from './context/FiguresContext.tsx'

export default function App() {
  const { tab } = useFigures()

  return (
    <div className="flex h-dvh min-w-0 flex-col overflow-hidden bg-[#f4f1ea] text-stone-900">
      <TopNav />
      <main className="min-h-0 min-w-0 flex-1">
        <div className={tab === 'explore' ? 'h-full min-w-0' : 'hidden'}>
          <ExploreView active={tab === 'explore'} />
        </div>
        <div className={tab === 'manage' ? 'h-full min-w-0' : 'hidden'}>
          <ManageView />
        </div>
      </main>
    </div>
  )
}

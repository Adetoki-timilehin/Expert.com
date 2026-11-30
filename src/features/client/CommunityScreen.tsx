import { useState } from 'react'
import { filterFeed, speciesFilterLabel, speciesWithPosts, type FeedFilter, type FeedItem } from '../../data/community'
import { Sheet } from './ClientAtoms'
import CommunityCard from './CommunityCard'

export default function CommunityScreen({
  items,
  filter,
  onFilterChange,
  onOpenPost,
  onAsk,
}: {
  items: FeedItem[]
  filter: FeedFilter
  onFilterChange: (filter: FeedFilter) => void
  onOpenPost: (id: string) => void
  onAsk: () => void
}) {
  const [filterOpen, setFilterOpen] = useState(false)
  const visible = filterFeed(items, filter)
  const filtered = filter !== 'all'
  const options: { id: FeedFilter; label: string }[] = [
    { id: 'all', label: 'All pets' },
    ...speciesWithPosts().map((id) => ({ id, label: speciesFilterLabel(id) })),
  ]

  function choose(next: FeedFilter) {
    onFilterChange(next)
    setFilterOpen(false)
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="flex items-end justify-between gap-3 pt-2 pb-4">
        <div className="min-w-0">
          <h1 className="font-display text-[30px] leading-tight text-[var(--color-slate-100)]">Community</h1>
          <p className="text-[12px] text-[var(--color-slate-400)]">Questions from pet owners, answered by our experts</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            aria-label={filtered ? `Filter: ${speciesFilterLabel(filter)}` : 'Filter'}
            className="relative w-10 h-10 rounded-xl border flex items-center justify-center bg-[var(--color-slate-900)] border-[var(--color-slate-700)] text-[var(--color-slate-200)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>
            {filtered && (
              <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--color-accent)]" />
            )}
          </button>
          <button
            type="button"
            onClick={onAsk}
            aria-label="Ask the community"
            className="min-h-10 pl-3 pr-4 rounded-xl text-[12px] font-semibold flex items-center gap-1.5 text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Ask
          </button>
        </div>
      </div>

      {/* With a filter on, say so and offer a one-tap way back to everything */}
      {filtered && (
        <div className="flex items-center gap-2 mb-4 text-[12px] text-[var(--color-slate-400)]">
          <span>
            Showing <span className="font-semibold text-[var(--color-slate-200)]">{speciesFilterLabel(filter)}</span>
          </span>
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className="min-h-10 px-1 font-semibold text-[var(--color-accent-text)]"
          >
            Clear
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        <p className="rounded-3xl p-4 border text-[12px] bg-[var(--color-slate-900)] border-[var(--color-slate-700)] text-[var(--color-slate-400)]">
          No questions about these pets yet.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <CommunityCard key={item.post.id} item={item} onOpen={() => onOpenPost(item.post.id)} />
          ))}
        </div>
      )}

      {filterOpen && (
        <Sheet label="Filter questions" onClose={() => setFilterOpen(false)}>
          <p className="text-[15px] leading-snug font-semibold mb-3 text-[var(--color-slate-100)]">Show questions about</p>
          <div role="radiogroup" aria-label="Show questions about" className="mb-2">
            {options.map((option) => {
              const selected = filter === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(option.id)}
                  className="w-full min-h-12 flex items-center justify-between text-left text-[14px] border-b border-[var(--color-slate-800)] last:border-b-0 text-[var(--color-slate-100)]"
                >
                  <span className={selected ? 'font-semibold' : ''}>{option.label}</span>
                  {selected && (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent-text)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12.5 10 17 19 7" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
        </Sheet>
      )}
    </div>
  )
}

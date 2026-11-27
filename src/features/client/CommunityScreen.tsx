import { speciesOptions, type SpeciesId } from '../../data/pets'
import { filterFeed, speciesWithPosts, type FeedFilter, type FeedItem } from '../../data/community'
import { Chip } from './ClientAtoms'
import CommunityCard from './CommunityCard'

export default function CommunityScreen({
  items,
  filter,
  yourSpecies,
  onFilterChange,
  onOpenPost,
  onAsk,
}: {
  items: FeedItem[]
  filter: FeedFilter
  // Species shown under "Your pets": the selected pet's, or the household's
  yourSpecies: SpeciesId[]
  onFilterChange: (filter: FeedFilter) => void
  onOpenPost: (id: string) => void
  onAsk: () => void
}) {
  const visible = filterFeed(items, filter, yourSpecies)
  const chips: { id: FeedFilter; label: string }[] = [
    ...(yourSpecies.length > 0 ? [{ id: 'yours' as const, label: 'Your pets' }] : []),
    { id: 'all', label: 'All' },
    ...speciesWithPosts().map((id) => ({ id, label: speciesOptions.find((s) => s.id === id)?.label ?? id })),
  ]

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="flex items-end justify-between gap-3 pt-2 pb-4">
        <div className="min-w-0">
          <h1 className="font-display text-[30px] leading-tight text-[var(--color-slate-100)]">Community</h1>
          <p className="text-[12px] text-[var(--color-slate-400)]">Questions from pet owners, answered by our experts</p>
        </div>
        <button
          type="button"
          onClick={onAsk}
          className="min-h-10 px-4 rounded-xl text-[12px] font-semibold flex-shrink-0 text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] transition-colors"
        >
          Ask the community
        </button>
      </div>

      <div className="-mx-5 px-5 mb-4 overflow-x-auto">
        <div className="flex gap-2 w-max" role="group" aria-label="Filter questions">
          {chips.map((chip) => (
            <Chip key={chip.id} label={chip.label} selected={filter === chip.id} onClick={() => onFilterChange(chip.id)} />
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-3xl p-4 border text-[12px] bg-[var(--color-slate-900)] border-[var(--color-slate-700)] text-[var(--color-slate-400)]">
          No questions here yet.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <CommunityCard key={item.post.id} item={item} onOpen={() => onOpenPost(item.post.id)} />
          ))}
        </div>
      )}
    </div>
  )
}

import { findExpertWithTier } from '../../data/pets'
import { tiers } from '../../data/tiers'
import type { FeedItem } from '../../data/community'
import { ExpertPhoto, SectionLabel, TierBadge } from './ClientAtoms'

// An expert's full profile, opened by tapping their name. Favourites are offered the owner's
// requests first at the level the owner chooses; the owner still never picks an expert directly.
export default function ExpertProfileScreen({
  name,
  favourite,
  onToggleFavourite,
  answered = [],
  onOpenPost,
}: {
  name: string
  favourite: boolean
  onToggleFavourite: () => void
  // Community posts this expert answered
  answered?: FeedItem[]
  onOpenPost?: (id: string) => void
}) {
  const found = findExpertWithTier(name)
  if (!found) {
    return (
      <div className="flex-1 px-5 pt-2 animate-fade-in">
        <p className="text-[13px] text-[var(--color-slate-400)]">This expert's profile isn't available.</p>
      </div>
    )
  }
  const { expert, tierId } = found
  const tier = tiers[tierId]

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="flex flex-col items-center text-center pt-2 pb-5">
        <ExpertPhoto expert={expert} className="w-24 h-24 rounded-full object-cover mb-3" />
        <h1 className="font-display text-[26px] leading-tight text-[var(--color-slate-100)]">{expert.name}</h1>
        <p className="text-[13px] mt-0.5 text-[var(--color-slate-400)]">{expert.title}</p>
        <div className="flex items-center gap-2 mt-2">
          <TierBadge tierId={tierId} size="md" />
          <span className="text-[12px] font-semibold text-[var(--color-accent-text)]">
            {expert.rating} · {expert.reviewCount}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleFavourite}
        aria-pressed={favourite}
        className="w-full min-h-12 mb-2 rounded-2xl border flex items-center justify-center gap-2 text-[14px] font-semibold transition-colors"
        style={{
          background: favourite ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
          borderColor: favourite ? 'var(--color-accent)' : 'var(--color-slate-700)',
          color: favourite ? 'var(--color-accent-text)' : 'var(--color-slate-100)',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill={favourite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
        </svg>
        {favourite ? 'In your favourites' : 'Add to favourites'}
      </button>
      <p className="text-[11px] leading-relaxed mb-6 text-center text-[var(--color-slate-400)]">
        When you ask for help at {tier.name} level, we offer it to your favourites first if they're free.
      </p>

      <div className="rounded-3xl p-4 mb-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
        <div className="flex items-start justify-between gap-4 py-1.5">
          <span className="text-[12px] text-[var(--color-slate-400)]">Experience</span>
          <span className="text-[12px] font-semibold text-right text-[var(--color-slate-100)]">{expert.credentials}</span>
        </div>
        <div className="flex items-start justify-between gap-4 py-1.5">
          <span className="text-[12px] text-[var(--color-slate-400)]">Based in</span>
          <span className="text-[12px] font-semibold text-right text-[var(--color-slate-100)]">{expert.location}</span>
        </div>
        <div className="flex items-start justify-between gap-4 py-1.5">
          <span className="text-[12px] text-[var(--color-slate-400)]">Level</span>
          <span className="text-[12px] font-semibold text-right text-[var(--color-slate-100)]">{tier.name}</span>
        </div>
      </div>

      <SectionLabel className="mb-2">Checked by Peasy</SectionLabel>
      <ul className="rounded-3xl p-4 mb-4 space-y-2 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
        {expert.verificationItems.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="flex-shrink-0 mt-0.5">
              <path d="M2.5 6.5l2.5 2.5 4.5-5" stroke="var(--color-accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-[12px] leading-relaxed text-[var(--color-slate-200)]">{item}</span>
          </li>
        ))}
      </ul>

      {answered.length > 0 && (
        <>
          <SectionLabel className="mb-2">Answers in Community · {answered.length}</SectionLabel>
          <div className="rounded-3xl px-4 border divide-y bg-[var(--color-slate-900)] border-[var(--color-slate-700)] divide-[var(--color-slate-800)]">
            {answered.map((item) => (
              <button
                key={item.post.id}
                type="button"
                onClick={() => onOpenPost?.(item.post.id)}
                className="w-full min-h-12 py-3 text-left text-[13px] font-semibold leading-snug text-[var(--color-slate-100)]"
              >
                {item.post.title}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

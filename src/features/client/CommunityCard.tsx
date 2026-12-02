import { topicOptions } from '../../data/pets'
import { agoLabel, findExpert, leadAnswer, petLine, tierShortLabel, type FeedItem } from '../../data/community'
import { ExpertPhoto } from './ClientAtoms'
import PetAvatar from './PetAvatar'
import { PawIcon } from './PetSwitcher'

// The pet's photo for a post; a paw when the owner asked without choosing a pet
export function PostAvatar({ item, size = 'md' }: { item: FeedItem; size?: 'sm' | 'md' | 'lg' }) {
  const { post } = item
  if (!post.petName) {
    const box = size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-8 h-8' : 'w-12 h-12'
    return (
      <span aria-hidden="true" className={`${box} rounded-full flex items-center justify-center flex-shrink-0 bg-[var(--color-slate-800)]`}>
        <PawIcon size={size === 'sm' ? 14 : 20} />
      </span>
    )
  }
  return (
    <PetAvatar
      pet={item.pets[0] ?? { name: post.petName, image: post.image, imagePosition: post.imagePosition, avatarTone: 3 }}
      size={size}
      decorative
    />
  )
}

export function TopicTags({ topics }: { topics: FeedItem['post']['topics'] }) {
  const labels = topicOptions.filter((topic) => topics.includes(topic.id)).map((topic) => topic.label)
  return (
    // A span, since it also sits inside the card's button
    <span className="flex flex-wrap gap-1.5">
      {labels.map((label) => (
        <span key={label} className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-[var(--color-slate-800)] text-[var(--color-slate-200)]">
          {label}
        </span>
      ))}
    </span>
  )
}

// A question in the feed (and on Home): pet, title, tags, who answered, and how many owners replied
export default function CommunityCard({ item, onOpen, compact = false }: { item: FeedItem; onOpen: () => void; compact?: boolean }) {
  const { post } = item
  // The most senior expert leads the preview (a Senior over an Academy answer)
  const first = leadAnswer(post.answers)
  const firstExpert = first ? findExpert(first.expertName) : undefined
  const more = post.answers.length - 1
  const replies = post.ownerReplies.length

  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full rounded-3xl p-4 border text-left bg-[var(--color-slate-900)] border-[var(--color-slate-700)]"
    >
      <span className="flex items-start gap-3">
        <PostAvatar item={item} size={compact ? 'sm' : 'md'} />
        <span className="min-w-0 flex-1">
          {item.own && (
            <span className="inline-block rounded-full px-2 py-0.5 mb-1 text-[10px] font-semibold bg-[var(--color-accent-soft)] text-[var(--color-accent-text)]">
              Your question
            </span>
          )}
          <span className="block text-[14px] font-semibold leading-snug line-clamp-2 text-[var(--color-slate-100)]">{post.title}</span>
          <span className="block text-[11px] mt-0.5 text-[var(--color-slate-400)]">
            {petLine(post) || agoLabel(post.postedAt)}
          </span>
        </span>
      </span>

      {!compact && post.topics.length > 0 && (
        <span className="block mt-3">
          <TopicTags topics={post.topics} />
        </span>
      )}

      <span className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--color-slate-800)]">
        {first ? (
          <>
            {firstExpert && <ExpertPhoto expert={firstExpert} decorative className="w-5 h-5 rounded-full object-cover" />}
            <span className="min-w-0 text-[11px] text-[var(--color-slate-200)]">
              Answered by <span className="font-semibold">{first.expertName}</span> · {tierShortLabel(first.tierId)}
              {more > 0 && <span className="text-[var(--color-slate-400)]"> +{more} more</span>}
            </span>
          </>
        ) : (
          <span className="text-[11px] text-[var(--color-slate-400)]">Waiting for an expert</span>
        )}
        {replies > 0 && (
          <span className="ml-auto flex-shrink-0 flex items-center gap-1 text-[11px] text-[var(--color-slate-400)]">
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span className="sr-only">{replies === 1 ? '1 owner reply' : `${replies} owner replies`}</span>
            <span aria-hidden="true">{replies}</span>
          </span>
        )}
      </span>
    </button>
  )
}

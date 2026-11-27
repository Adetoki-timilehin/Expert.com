import { useState } from 'react'
import { lowestPrice } from '../../data/pets'
import { agoLabel, findExpert, petLine, type FeedItem } from '../../data/community'
import { AccentBtn, ExpertPhoto, SectionLabel, Sheet, TierBadge } from './ClientAtoms'
import { PostAvatar, TopicTags } from './CommunityCard'

export default function CommunityPostScreen({
  item,
  helpful,
  onToggleHelpful,
  onAskExpert,
  onDelete,
}: {
  item: FeedItem
  // Ids of answers the owner marked helpful
  helpful: string[]
  onToggleHelpful: (answerId: string) => void
  onAskExpert: () => void
  // Own questions only
  onDelete?: () => void
}) {
  const { post } = item
  const [confirmDelete, setConfirmDelete] = useState(false)
  const askLabel = `Ask an expert privately · from £${lowestPrice()}`

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      {/* Question */}
      <div className="pt-2 pb-5">
        <div className="flex items-center gap-3 mb-3">
          <PostAvatar item={item} />
          <div className="min-w-0">
            {petLine(post) && <p className="text-[12px] font-semibold text-[var(--color-slate-200)]">{petLine(post)}</p>}
            <p className="text-[11px] text-[var(--color-slate-400)]">
              {item.own ? 'You' : post.ownerFirstName} · {agoLabel(post.postedAt)}
            </p>
          </div>
        </div>
        {item.own && (
          <span className="inline-block rounded-full px-2 py-0.5 mb-2 text-[10px] font-semibold bg-[var(--color-accent-soft)] text-[var(--color-accent-text)]">
            Your question
          </span>
        )}
        <h1 className="font-display text-[22px] leading-tight mb-3 text-[var(--color-slate-100)]">{post.title}</h1>
        {post.body && <p className="text-[13px] leading-[1.65] mb-3 text-[var(--color-slate-200)]">{post.body}</p>}
        <TopicTags topics={post.topics} />
      </div>

      {item.own ? (
        <>
          {/* Scripted demo: no answer ever arrives */}
          <div className="rounded-3xl p-4 mb-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
            <p className="text-[13px] font-semibold text-[var(--color-slate-100)]">Waiting for an expert</p>
            <p className="text-[12px] mt-0.5 text-[var(--color-slate-400)]">Answers will appear here.</p>
          </div>
          <div className="rounded-3xl p-4 mb-4 bg-[var(--color-accent-soft)]">
            <p className="text-[13px] font-semibold mb-3 text-[var(--color-slate-100)]">Want an answer now?</p>
            <AccentBtn onClick={onAskExpert}>{askLabel}</AccentBtn>
          </div>
          {onDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full min-h-11 rounded-2xl text-[12px] font-semibold text-[var(--color-slate-400)]"
            >
              Delete question
            </button>
          )}
          {confirmDelete && onDelete && (
            <Sheet label="Delete this question?" onClose={() => setConfirmDelete(false)}>
              <p className="text-[15px] leading-snug font-semibold mb-2 text-[var(--color-slate-100)]">Delete this question?</p>
              <p className="text-[13px] leading-relaxed mb-6 text-[var(--color-slate-400)]">It will be removed from the community.</p>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="w-full min-h-12 mb-3 rounded-2xl border text-[13px] font-semibold border-[var(--color-slate-700)] bg-[var(--color-slate-900)] text-[var(--color-slate-200)]"
              >
                Keep it
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="w-full min-h-12 rounded-2xl text-[13px] font-semibold text-white bg-[var(--color-slate-100)]"
              >
                Delete question
              </button>
            </Sheet>
          )}
        </>
      ) : (
        <>
          <SectionLabel className="mb-2">
            {post.answers.length} {post.answers.length === 1 ? 'answer' : 'answers'}
          </SectionLabel>
          <div className="space-y-3 mb-6">
            {post.answers.map((answer) => {
              const expert = findExpert(answer.expertName)
              const marked = helpful.includes(answer.id)
              return (
                <article key={answer.id} className="rounded-3xl p-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
                  <div className="flex items-center gap-3 mb-3">
                    {expert && <ExpertPhoto expert={expert} decorative className="w-10 h-10 rounded-full object-cover" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-[13px] font-semibold text-[var(--color-slate-100)]">{answer.expertName}</p>
                        <TierBadge tierId={answer.tierId} />
                      </div>
                      <p className="text-[11px] text-[var(--color-slate-400)]">{agoLabel(answer.answeredAt)}</p>
                    </div>
                  </div>
                  <p className="text-[13px] leading-[1.65] text-[var(--color-slate-200)]">{answer.text}</p>

                  {answer.sources.length > 0 && (
                    <div className="mt-3">
                      <SectionLabel className="mb-1">Based on</SectionLabel>
                      <ul className="space-y-1">
                        {answer.sources.map((source) => (
                          <li key={source.url}>
                            <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-[11px] underline text-[var(--color-slate-400)]">
                              {source.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleHelpful(answer.id)}
                    aria-pressed={marked}
                    className="min-h-10 mt-3 px-3 rounded-xl border text-[11px] font-semibold transition-colors"
                    style={{
                      background: marked ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
                      borderColor: marked ? 'var(--color-accent)' : 'var(--color-slate-700)',
                      color: marked ? 'var(--color-accent-text)' : 'var(--color-slate-400)',
                    }}
                  >
                    Helpful · {answer.helpfulCount + (marked ? 1 : 0)}
                  </button>
                </article>
              )
            })}
          </div>

          <p className="text-[11px] leading-relaxed mb-3 text-[var(--color-slate-400)]">
            General information, not a diagnosis. For advice about your pet, ask an expert privately.
          </p>
          <AccentBtn onClick={onAskExpert}>{askLabel}</AccentBtn>
        </>
      )}
    </div>
  )
}

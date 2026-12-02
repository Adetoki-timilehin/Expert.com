import { useState } from 'react'
import { agoLabel, findExpert, petLine, REPLY_MAX, sortOwnerReplies, type FeedItem, type OwnerReply } from '../../data/community'
import { AccentBtn, ExpertPhoto, SectionLabel, Sheet, TierBadge } from './ClientAtoms'
import { PostAvatar, TopicTags } from './CommunityCard'

const REPLY_MIN = 10

function HelpfulButton({ count, marked, onToggle }: { count: number; marked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={marked}
      className="min-h-10 mt-3 px-3 rounded-xl border text-[11px] font-semibold transition-colors"
      style={{
        background: marked ? 'var(--color-accent-soft)' : 'var(--color-slate-900)',
        borderColor: marked ? 'var(--color-accent)' : 'var(--color-slate-700)',
        color: marked ? 'var(--color-accent-text)' : 'var(--color-slate-400)',
      }}
    >
      Helpful · {count + (marked ? 1 : 0)}
    </button>
  )
}

// Another owner's experience: plainer than an expert answer, with no badge or sources
// Your photo on your own replies; initials for other owners
function OwnerAvatar({ reply, ownerPhoto }: { reply: OwnerReply; ownerPhoto: string }) {
  if (reply.own && ownerPhoto) {
    return <img src={ownerPhoto} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
  }
  return (
    <span
      aria-hidden="true"
      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-[12px] font-semibold bg-[var(--color-slate-700)] text-[var(--color-slate-200)]"
    >
      {reply.authorFirstName[0]}
    </span>
  )
}

function OwnerReplyCard({
  reply,
  marked,
  ownerPhoto,
  onToggleHelpful,
  onDelete,
  onViewExpert,
}: {
  reply: OwnerReply
  marked: boolean
  ownerPhoto: string
  onToggleHelpful: () => void
  onDelete: () => void
  onViewExpert: (name: string) => void
}) {
  const endorser = reply.endorsedBy ? findExpert(reply.endorsedBy.expertName) : undefined
  return (
    <article
      className="rounded-3xl p-4 border bg-[var(--color-slate-800)]"
      style={{ borderColor: reply.endorsedBy ? 'var(--color-accent-border)' : 'transparent' }}
    >
      {reply.endorsedBy && (
        <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
          {endorser && <ExpertPhoto expert={endorser} decorative className="w-5 h-5 rounded-full object-cover" />}
          <span className="text-[11px] font-semibold text-[var(--color-accent-text)]">
            Endorsed by{' '}
            <button type="button" onClick={() => onViewExpert(reply.endorsedBy!.expertName)} className="underline underline-offset-2">
              {reply.endorsedBy.expertName}
            </button>
          </span>
          <TierBadge tierId={reply.endorsedBy.tierId} />
        </div>
      )}
      <div className="flex items-center gap-2.5 mb-2">
        <OwnerAvatar reply={reply} ownerPhoto={ownerPhoto} />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-[var(--color-slate-100)]">
            {reply.own ? 'You' : reply.authorFirstName}
            {reply.authorContext && <span className="font-normal text-[var(--color-slate-400)]"> · {reply.authorContext}</span>}
          </p>
          <p className="text-[11px] text-[var(--color-slate-400)]">{agoLabel(reply.postedAt)}</p>
        </div>
      </div>
      <p className="text-[13px] leading-[1.6] text-[var(--color-slate-200)]">{reply.text}</p>
      {reply.own ? (
        <button type="button" onClick={onDelete} className="min-h-10 mt-2 text-[11px] font-semibold text-[var(--color-slate-400)]">
          Delete reply
        </button>
      ) : (
        <HelpfulButton count={reply.helpfulCount} marked={marked} onToggle={onToggleHelpful} />
      )}
    </article>
  )
}

export default function CommunityPostScreen({
  item,
  helpful,
  onToggleHelpful,
  onReply,
  onDeleteReply,
  onAskExpert,
  onDelete,
  onViewExpert,
  ownerPhoto,
}: {
  item: FeedItem
  // Ids of answers and owner replies the owner marked helpful
  helpful: string[]
  onToggleHelpful: (id: string) => void
  onReply: (text: string) => void
  onDeleteReply: (id: string) => void
  onAskExpert: () => void
  // Own questions only
  onDelete?: () => void
  onViewExpert: (name: string) => void
  // The owner's profile photo, shown on their replies ('' for initials)
  ownerPhoto: string
}) {
  const { post } = item
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [draft, setDraft] = useState('')
  const canReply = draft.trim().length >= REPLY_MIN

  function sendReply() {
    if (!canReply) return
    onReply(draft.trim())
    setDraft('')
  }

  // Owners talk to each other here; expert answers stay above, apart
  const ownerSection = (
    <section aria-labelledby="owner-replies" className="mb-6">
      <SectionLabel className="mb-0.5">
        <span id="owner-replies">From owners · {post.ownerReplies.length}</span>
      </SectionLabel>
      <p className="text-[11px] mb-3 text-[var(--color-slate-400)]">Personal experiences, not expert advice.</p>
      {post.ownerReplies.length > 0 && (
        <div className="space-y-2 mb-3">
          {sortOwnerReplies(post.ownerReplies).map((reply) => (
            <OwnerReplyCard
              key={reply.id}
              reply={reply}
              marked={helpful.includes(reply.id)}
              onToggleHelpful={() => onToggleHelpful(reply.id)}
              onDelete={() => onDeleteReply(reply.id)}
              ownerPhoto={ownerPhoto}
              onViewExpert={onViewExpert}
            />
          ))}
        </div>
      )}
      <label htmlFor="reply-text" className="block text-[12px] font-semibold mb-1.5 text-[var(--color-slate-200)]">
        Add a reply
      </label>
      <textarea
        id="reply-text"
        value={draft}
        maxLength={REPLY_MAX}
        rows={3}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Been through this? Share what happened."
        aria-describedby="reply-hint"
        className="w-full rounded-2xl px-4 py-3 text-[14px] leading-[1.6] resize-none text-[var(--color-slate-100)] outline-none border border-[var(--color-slate-700)] bg-[var(--color-slate-900)] focus:border-[var(--color-accent)] transition-colors"
      />
      <div className="flex items-center justify-between gap-3 mt-2">
        <p id="reply-hint" className="text-[11px] text-[var(--color-slate-400)]">
          Share your own experience. Leave advice to the experts.
        </p>
        <button
          type="button"
          onClick={sendReply}
          disabled={!canReply}
          className="flex-shrink-0 min-h-10 px-4 rounded-xl text-[12px] font-semibold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Reply
        </button>
      </div>
    </section>
  )
  const askLabel = 'Ask an expert privately'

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
          {ownerSection}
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
            {post.answers.length} expert {post.answers.length === 1 ? 'answer' : 'answers'}
          </SectionLabel>
          <div className="space-y-3 mb-6">
            {post.answers.map((answer) => {
              const expert = findExpert(answer.expertName)
              const marked = helpful.includes(answer.id)
              return (
                <article key={answer.id} className="rounded-3xl p-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
                  {/* Tapping the expert opens their full profile */}
                  <button
                    type="button"
                    onClick={() => onViewExpert(answer.expertName)}
                    aria-label={`${answer.expertName}, view profile`}
                    className="w-full flex items-center gap-3 mb-3 text-left"
                  >
                    {expert && <ExpertPhoto expert={expert} decorative className="w-10 h-10 rounded-full object-cover" />}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13px] font-semibold text-[var(--color-slate-100)]">{answer.expertName}</span>
                        <TierBadge tierId={answer.tierId} />
                      </span>
                      <span className="block text-[11px] text-[var(--color-slate-400)]">{agoLabel(answer.answeredAt)}</span>
                    </span>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="flex-shrink-0">
                      <path d="M6 4l4 4-4 4" stroke="var(--color-slate-400)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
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

                  <HelpfulButton count={answer.helpfulCount} marked={marked} onToggle={() => onToggleHelpful(answer.id)} />
                </article>
              )
            })}
          </div>

          {ownerSection}

          <p className="text-[11px] leading-relaxed mb-3 text-[var(--color-slate-400)]">
            General information, not a diagnosis. For advice about your pet, ask an expert privately.
          </p>
          <AccentBtn onClick={onAskExpert}>{askLabel}</AccentBtn>
        </>
      )}
    </div>
  )
}

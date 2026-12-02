import { useState } from 'react'
import { topicOptions, type TopicId } from '../../data/pets'
import { QUESTION_DETAILS_MAX, QUESTION_TITLE_MAX, type OwnQuestion } from '../../data/community'
import type { PetProfile } from '../../data/household'
import { AccentBtn, AvatarChoice, Chip, ChipGroup, EmergencyCard } from './ClientAtoms'
import PetAvatar from './PetAvatar'

export default function AskCommunityScreen({
  pets,
  onPost,
}: {
  pets: PetProfile[]
  onPost: (question: Omit<OwnQuestion, 'id' | 'postedAt'>) => void
}) {
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  // None by default: a general question needn't be about a pet
  const [petIds, setPetIds] = useState<string[]>([])
  const [topics, setTopics] = useState<TopicId[]>([])
  const [emergency, setEmergency] = useState(false)
  const [showEmergencyCard, setShowEmergencyCard] = useState(false)

  const ready = title.trim().length > 0 && topics.length > 0

  function togglePet(id: string) {
    setPetIds((current) => (current.includes(id) ? current.filter((p) => p !== id) : [...current, id]))
  }

  function toggleTopic(id: TopicId) {
    setTopics((current) => (current.includes(id) ? current.filter((t) => t !== id) : [...current, id]))
  }

  // Same as the consultation landing: turning it on shows the emergency advice first
  function toggleEmergency() {
    if (emergency) {
      setEmergency(false)
      return
    }
    setEmergency(true)
    setShowEmergencyCard(true)
  }

  if (showEmergencyCard) {
    return <EmergencyCard onClose={() => setShowEmergencyCard(false)} closeLabel="Back to my question" />
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="text-[var(--color-slate-100)] text-[19px] font-semibold leading-tight">Ask the community</h1>
        <p className="text-[12px] mt-1 text-[var(--color-slate-400)]">
          Anyone can read it. Experts and other owners can reply.
        </p>
      </div>

      <div className="space-y-5 mb-6">
        <label className="block">
          <span className="flex items-baseline justify-between mb-2">
            <span className="text-[13px] font-medium text-[var(--color-slate-200)]">
              Your question<span className="text-[var(--color-slate-400)]"> (required)</span>
            </span>
            <span className="text-[11px] text-[var(--color-slate-600)]">{title.length}/{QUESTION_TITLE_MAX}</span>
          </span>
          <input
            value={title}
            maxLength={QUESTION_TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. How often should I walk an older dog?"
            className="w-full min-h-12 rounded-2xl px-4 text-[14px] text-[var(--color-slate-100)] outline-none border border-[var(--color-slate-700)] bg-[var(--color-slate-900)] focus:border-[var(--color-accent)] transition-colors"
          />
        </label>

        <label className="block">
          <span className="flex items-baseline justify-between mb-2">
            <span className="text-[13px] font-medium text-[var(--color-slate-200)]">Details (optional)</span>
            <span className="text-[11px] text-[var(--color-slate-600)]">{details.length}/{QUESTION_DETAILS_MAX}</span>
          </span>
          <textarea
            value={details}
            maxLength={QUESTION_DETAILS_MAX}
            rows={4}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full rounded-2xl px-4 py-3 text-[14px] leading-[1.6] resize-none text-[var(--color-slate-100)] outline-none border border-[var(--color-slate-700)] bg-[var(--color-slate-900)] focus:border-[var(--color-accent)] transition-colors"
          />
        </label>

        {pets.length > 0 && (
          <div role="group" aria-label="Which pets is it about? (optional, pick any)">
            <p className="text-[13px] font-medium mb-2 text-[var(--color-slate-200)]">
              Which pets is it about?<span className="text-[var(--color-slate-400)]"> (optional, pick any)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {pets.map((pet) => (
                <AvatarChoice key={pet.id} label={pet.name} selected={petIds.includes(pet.id)} onClick={() => togglePet(pet.id)}>
                  <PetAvatar pet={pet} size="sm" decorative />
                </AvatarChoice>
              ))}
            </div>
          </div>
        )}

        <ChipGroup label="What's it about? Pick at least one">
          {topicOptions.map((option) => (
            <Chip key={option.id} label={option.label} selected={topics.includes(option.id)} onClick={() => toggleTopic(option.id)} />
          ))}
        </ChipGroup>

        <button
          type="button"
          onClick={toggleEmergency}
          aria-pressed={emergency}
          className="w-full rounded-2xl px-4 py-3 border flex items-center gap-3 text-left"
          style={{
            background: emergency ? 'var(--color-slate-800)' : 'var(--color-slate-900)',
            borderColor: emergency ? 'var(--color-slate-200)' : 'var(--color-slate-700)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="flex-shrink-0">
            <path d="M9 2.5l7 12.5H2L9 2.5z" stroke="var(--color-slate-200)" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M9 7.5v3M9 12.5h.01" stroke="var(--color-slate-200)" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-[var(--color-slate-100)]">It's an emergency</span>
            <span className="block text-[11px] text-[var(--color-slate-400)]">
              {emergency ? "Please contact a vet now. Don't wait for an answer here." : 'Poisoning, collapse, trouble breathing, seizure, heavy bleeding'}
            </span>
          </span>
        </button>
      </div>

      <p className="text-[11px] leading-relaxed mb-3 text-[var(--color-slate-400)]">
        Your question will be public. Don't include your name, address or phone number.
      </p>
      {/* While it's an emergency the only action is getting help, not posting */}
      {emergency ? (
        <AccentBtn onClick={() => setShowEmergencyCard(true)} className="mt-auto">Get help now</AccentBtn>
      ) : (
        <AccentBtn
          onClick={() => ready && onPost({ title: title.trim(), details: details.trim(), petIds, topics })}
          disabled={!ready}
          className="mt-auto"
        >
          Post question
        </AccentBtn>
      )}
    </div>
  )
}

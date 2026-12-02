import { repeatLabel, type PastConsultation, type PetProfile, type SuggestedReminder } from '../../data/household'
import { SectionLabel } from './ClientAtoms'
import PetAvatar from './PetAvatar'

// "In 2 days", "In 2 weeks"
function whenLabel(suggestion: SuggestedReminder): string {
  const days = suggestion.inDays
  const when = days === 1 ? 'Tomorrow' : days < 14 ? `In ${days} days` : `In ${Math.round(days / 7)} weeks`
  return suggestion.repeat === 'none' ? when : `${when}, then ${repeatLabel(suggestion.repeat).toLowerCase()}`
}

// Reminders the expert suggested. Nothing is added until the owner taps Add.
export default function SuggestedReminders({
  consultation,
  pets,
  onAdd,
}: {
  consultation: PastConsultation
  pets: PetProfile[]
  onAdd: (suggestionId: string) => void
}) {
  // Only suggestions for pets still on the profile
  const suggestions = (consultation.suggestedReminders ?? []).filter((s) => pets.some((p) => p.id === s.petId))
  if (suggestions.length === 0) return null
  const added = consultation.addedSuggestionIds ?? []

  return (
    <section className="mb-4" aria-label="Suggested reminders">
      <SectionLabel className="mb-2">Suggested reminders</SectionLabel>
      <div className="rounded-3xl px-4 border divide-y bg-[var(--color-slate-900)] border-[var(--color-slate-700)] divide-[var(--color-slate-800)]">
        {suggestions.map((suggestion) => {
          const pet = pets.find((p) => p.id === suggestion.petId)
          const isAdded = added.includes(suggestion.id)
          return (
            <div key={suggestion.id} className="flex items-center gap-3 py-3">
              {pet && <PetAvatar pet={pet} size="sm" decorative />}
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-snug text-[var(--color-slate-100)]">{suggestion.title}</p>
                <p className="text-[11px] mt-0.5 text-[var(--color-slate-400)]">{whenLabel(suggestion)}</p>
              </div>
              {isAdded ? (
                <span className="flex items-center gap-1 text-[11px] font-semibold flex-shrink-0 text-[var(--color-accent-text)]">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M2.5 6.5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Added
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onAdd(suggestion.id)}
                  aria-label={`Add reminder: ${suggestion.title}`}
                  className="min-h-10 px-3 rounded-xl border text-[11px] font-semibold flex-shrink-0 border-[var(--color-accent-border)] text-[var(--color-accent-text)] bg-[var(--color-slate-900)]"
                >
                  + Add
                </button>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

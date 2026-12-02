import { scopeNotice } from '../../data/pets'
import { tiers } from '../../data/tiers'
import { consultationStatusLabel, formatShortDate, type PastConsultation, type PetProfile } from '../../data/household'
import { SectionLabel } from './ClientAtoms'
import PetAvatar from './PetAvatar'
import SuggestedReminders from './SuggestedReminders'

// Read-only record of a finished consultation
export default function ConsultationDetailScreen({
  consultation,
  pets,
  onAddSuggestedReminder,
  onViewExpert,
}: {
  consultation: PastConsultation
  pets: PetProfile[]
  onAddSuggestedReminder: (suggestionId: string) => void
  onViewExpert: (name: string) => void
}) {
  const about = pets.filter((pet) => consultation.petIds.includes(pet.id))
  const tier = tiers[consultation.tierId]

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="pt-2 pb-5">
        <p className="text-[11px] uppercase tracking-wide font-semibold text-[var(--color-slate-400)]">
          {formatShortDate(consultation.date)} · {consultation.format === 'call' ? 'Call' : 'Chat'}
          {consultationStatusLabel(consultation) && ` · ${consultationStatusLabel(consultation)}`}
        </p>
        <h1 className="font-display text-[26px] leading-tight text-[var(--color-slate-100)]">{consultation.title}</h1>
      </div>

      <div className="rounded-3xl p-4 mb-4 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
        <div className="flex items-center justify-between gap-3 py-1">
          <span className="text-[12px] text-[var(--color-slate-400)]">Expert</span>
          <button
            type="button"
            onClick={() => onViewExpert(consultation.expertName)}
            className="min-h-10 text-[12px] font-semibold text-right underline underline-offset-2 text-[var(--color-slate-100)]"
          >
            {consultation.expertName}
          </button>
        </div>
        {tier && (
          <div className="flex items-center justify-between gap-3 py-1">
            <span className="text-[12px] text-[var(--color-slate-400)]">Level</span>
            <span className="text-[12px] font-semibold text-right text-[var(--color-slate-100)]">{tier.name}</span>
          </div>
        )}
        {about.length > 0 && (
          <div className="flex items-center justify-between gap-3 py-1">
            <span className="text-[12px] text-[var(--color-slate-400)]">About</span>
            <span className="flex items-center gap-2">
              {about.map((pet) => (
                <span key={pet.id} className="flex items-center gap-1.5">
                  <PetAvatar pet={pet} size="sm" decorative />
                  <span className="text-[12px] font-semibold text-[var(--color-slate-100)]">{pet.name}</span>
                </span>
              ))}
            </span>
          </div>
        )}
      </div>

      {consultation.status ? (
        // A cancelled call has no outcome, just what happened and any refund
        <p className="rounded-3xl p-4 mb-4 border text-[13px] leading-[1.65] bg-[var(--color-slate-900)] border-[var(--color-slate-700)] text-[var(--color-slate-200)]">
          {consultation.summary}
          {consultation.refund ? ` £${consultation.refund} was refunded to your Visa ending 4242.` : ' It was cancelled less than 24 hours before, so it was not refunded.'}
        </p>
      ) : (
        <>
          <SectionLabel className="mb-2">Expert summary</SectionLabel>
          <p className="rounded-3xl p-4 mb-4 border text-[13px] leading-[1.65] bg-[var(--color-slate-900)] border-[var(--color-slate-700)] text-[var(--color-slate-200)]">
            {consultation.summary}
          </p>

          <SectionLabel className="mb-2">Next steps</SectionLabel>
          <div className="rounded-3xl p-4 mb-4 space-y-3 border bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
            {consultation.nextSteps.map((step, index) => (
              <div key={step} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold bg-[var(--color-accent-soft)] text-[var(--color-accent-text)]">
                  {index + 1}
                </span>
                <span className="text-[12px] leading-relaxed text-[var(--color-slate-200)]">{step}</span>
              </div>
            ))}
          </div>

          <SuggestedReminders consultation={consultation} pets={pets} onAdd={onAddSuggestedReminder} />
        </>
      )}

      {consultation.sources && consultation.sources.length > 0 && (
        <>
          <SectionLabel className="mb-2">Based on</SectionLabel>
          <ul className="mb-4 space-y-1">
            {consultation.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-[11px] underline text-[var(--color-slate-400)]">
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="text-[10px] leading-relaxed text-[var(--color-slate-600)]">
        {scopeNotice}
      </p>
    </div>
  )
}

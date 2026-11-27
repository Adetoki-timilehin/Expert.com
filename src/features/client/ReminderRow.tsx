import {
  dueLabel,
  formatShortDate,
  isOverdue,
  reminderTypeLabel,
  repeatLabel,
  type PetProfile,
  type Reminder,
} from '../../data/household'
import PetAvatar from './PetAvatar'

// One reminder in a list. `pet` shows its avatar (used when looking at all pets);
// `showMeta` adds the type and repeat line (used on the Reminders screen).
export default function ReminderRow({
  reminder,
  pet,
  showMeta = false,
  onDone,
}: {
  reminder: Reminder
  pet?: PetProfile
  showMeta?: boolean
  onDone?: () => void
}) {
  const overdue = isOverdue(reminder)
  const meta = [reminderTypeLabel(reminder.type), reminder.repeat !== 'none' ? repeatLabel(reminder.repeat) : '']
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex items-center gap-3 py-3">
      {/* The name is shown in the meta line when there is one */}
      {pet && <PetAvatar pet={pet} size="sm" decorative={showMeta} />}
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold leading-snug text-[var(--color-slate-100)]">
          {reminder.title}
        </p>
        {showMeta && (
          <p className="text-[11px] mt-0.5 text-[var(--color-slate-400)]">
            {pet ? `${pet.name} · ` : ''}{meta}
          </p>
        )}
        {reminder.done ? (
          <p className="text-[11px] mt-1 text-[var(--color-slate-400)]">Done · was due {formatShortDate(reminder.dueDate)}</p>
        ) : overdue ? (
          <span
            className="inline-block text-[10px] font-semibold rounded-full px-2 py-0.5 mt-1"
            style={{ background: 'var(--color-slate-100)', color: 'var(--color-ground-base)' }}
          >
            {dueLabel(reminder)}
          </span>
        ) : (
          <p className="text-[11px] mt-1 text-[var(--color-slate-400)]">
            {dueLabel(reminder)} · {formatShortDate(reminder.dueDate)}
          </p>
        )}
      </div>
      {onDone && !reminder.done && (
        <button
          type="button"
          onClick={onDone}
          aria-label={`Mark ${reminder.title}${pet ? ` for ${pet.name}` : ''} as done`}
          className="min-h-10 px-3 rounded-xl border flex items-center gap-1.5 text-[11px] font-semibold flex-shrink-0"
          style={{ borderColor: 'var(--color-accent-border)', color: 'var(--color-accent-text)', background: 'var(--color-slate-900)' }}
        >
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2.5 6.5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Done
        </button>
      )}
    </div>
  )
}

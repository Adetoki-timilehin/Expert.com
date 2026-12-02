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
// An empty circle marks it done, like a to-do list; a filled tick means it is done.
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
      {reminder.done ? (
        <span aria-hidden="true" className="w-10 h-10 -ml-2 flex items-center justify-center flex-shrink-0">
          <span className="w-6 h-6 rounded-full flex items-center justify-center bg-[var(--color-accent)]">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.5 6.5l2.5 2.5 4.5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        </span>
      ) : onDone ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={false}
          onClick={onDone}
          aria-label={`Mark ${reminder.title}${pet ? ` for ${pet.name}` : ''} as done`}
          className="group w-10 h-10 -ml-2 flex items-center justify-center flex-shrink-0"
        >
          <span className="w-6 h-6 rounded-full border-2 border-[var(--color-slate-600)] group-hover:border-[var(--color-accent)] transition-colors" />
        </button>
      ) : null}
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
          <p className="text-[11px] mt-1 text-[var(--color-slate-400)]">Done {formatShortDate(reminder.doneAt ?? reminder.dueDate)}</p>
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
    </div>
  )
}

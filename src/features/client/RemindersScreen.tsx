import { isOverdue, sortByDue, type ActivePet, type PetProfile, type Reminder } from '../../data/household'
import { SectionLabel } from './ClientAtoms'
import ReminderRow from './ReminderRow'

export default function RemindersScreen({
  pets,
  activePet,
  reminders,
  onDone,
  onAdd,
}: {
  pets: PetProfile[]
  // Already resolved by the caller: a pet id when only one pet exists
  activePet: ActivePet
  reminders: Reminder[]
  onDone: (reminderId: string) => void
  onAdd: () => void
}) {
  const pet = activePet === 'all' ? null : pets.find((p) => p.id === activePet) ?? null
  const visible = sortByDue(reminders.filter((r) => !pet || r.petId === pet.id))
  const sections: { label: string; items: Reminder[] }[] = [
    { label: 'Overdue', items: visible.filter((r) => isOverdue(r)) },
    { label: 'Upcoming', items: visible.filter((r) => !r.done && !isOverdue(r)) },
    // Most recently done first
    {
      label: 'Done',
      items: visible
        .filter((r) => r.done)
        .sort((a, b) => (b.doneAt ?? b.dueDate).localeCompare(a.doneAt ?? a.dueDate)),
    },
  ]
  const petById = (id: string) => pets.find((p) => p.id === id)

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="flex items-end justify-between gap-3 pt-2 pb-5">
        <div className="min-w-0">
          <h1 className="font-display text-[30px] leading-tight text-[var(--color-slate-100)]">Reminders</h1>
          <p className="text-[12px] text-[var(--color-slate-400)]">{pet ? pet.name : 'All pets'}</p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={pets.length === 0}
          className="min-h-10 px-4 rounded-xl text-[12px] font-semibold flex-shrink-0 text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-40 transition-colors"
        >
          Add reminder
        </button>
      </div>

      {visible.length === 0 && (
        <p className="rounded-3xl p-4 mb-5 border text-[12px] bg-[var(--color-slate-900)] border-[var(--color-slate-700)] text-[var(--color-slate-400)]">
          No reminders yet. Add one for vaccinations, flea and worming treatments or check-ups.
        </p>
      )}

      {sections.filter((section) => section.items.length > 0).map((section) => (
        <section key={section.label} className="mb-5" aria-label={section.label}>
          <SectionLabel className="mb-2">{section.label}</SectionLabel>
          <div className="rounded-3xl px-4 border divide-y bg-[var(--color-slate-900)] border-[var(--color-slate-700)] divide-[var(--color-slate-800)]">
            {section.items.map((reminder) => (
              <ReminderRow
                key={reminder.id}
                reminder={reminder}
                pet={pet ? undefined : petById(reminder.petId)}
                showMeta
                onDone={() => onDone(reminder.id)}
              />
            ))}
          </div>
        </section>
      ))}

      <p className="text-[11px] leading-relaxed text-[var(--color-slate-600)]">
        Intervals depend on the product and your vet's advice.
      </p>
    </div>
  )
}

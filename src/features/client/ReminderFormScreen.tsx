import { useState } from 'react'
import {
  reminderTypes,
  repeatOptions,
  toIsoDate,
  type PetProfile,
  type Reminder,
  type ReminderRepeat,
  type ReminderType,
} from '../../data/household'
import { AccentBtn, AvatarChoice, Chip, ChipGroup, TextField } from './ClientAtoms'
import PetAvatar from './PetAvatar'

export default function ReminderFormScreen({
  pets,
  defaultPetId,
  onSave,
}: {
  pets: PetProfile[]
  defaultPetId: string
  // One reminder per pet chosen
  onSave: (reminders: Omit<Reminder, 'id'>[]) => void
}) {
  const [petIds, setPetIds] = useState<string[]>(defaultPetId ? [defaultPetId] : [])
  const [type, setType] = useState<ReminderType>('flea-tick')
  const [title, setTitle] = useState(reminderTypes.find((t) => t.id === 'flea-tick')?.defaultTitle ?? '')
  // Once the title is typed by hand, changing the type no longer replaces it
  const [titleEdited, setTitleEdited] = useState(false)
  const [dueDate, setDueDate] = useState(() => toIsoDate(new Date()))
  const [repeat, setRepeat] = useState<ReminderRepeat>('none')

  const chosen = pets.filter((p) => petIds.includes(p.id))
  const ready = title.trim().length > 0 && dueDate !== '' && chosen.length > 0

  function togglePet(id: string) {
    setPetIds((current) => (current.includes(id) ? current.filter((p) => p !== id) : [...current, id]))
  }

  function chooseType(next: ReminderType) {
    setType(next)
    if (!titleEdited) setTitle(reminderTypes.find((t) => t.id === next)?.defaultTitle ?? '')
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 pb-8 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="text-[var(--color-slate-100)] text-[19px] font-semibold leading-tight">Add reminder</h1>
        <p className="text-[12px] mt-1 text-[var(--color-slate-400)]">
          Reminders show on Home when they're due. Peasy doesn't send notifications yet.
        </p>
      </div>

      <div className="space-y-5 mb-6">
        {pets.length > 1 && (
          <div role="group" aria-label="Pets (pick one or more)">
            <p className="text-[13px] font-medium mb-2 text-[var(--color-slate-200)]">
              Pets<span className="text-[var(--color-slate-400)]"> (pick one or more)</span>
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

        <ChipGroup label="Type">
          {reminderTypes.map((option) => (
            <Chip key={option.id} label={option.label} selected={type === option.id} onClick={() => chooseType(option.id)} />
          ))}
        </ChipGroup>

        <TextField
          label="Title"
          value={title}
          onChange={(value) => { setTitle(value); setTitleEdited(true) }}
          required
        />

        <TextField label="Date" type="date" value={dueDate} onChange={setDueDate} required />

        <ChipGroup label="Repeat">
          {repeatOptions.map((option) => (
            <Chip key={option.id} label={option.label} selected={repeat === option.id} onClick={() => setRepeat(option.id)} />
          ))}
        </ChipGroup>
      </div>

      <AccentBtn
        onClick={() => ready && onSave(chosen.map((pet) => ({ petId: pet.id, type, title: title.trim(), dueDate, repeat })))}
        disabled={!ready}
        className="mt-auto"
      >
        {chosen.length > 1 ? `Save ${chosen.length} reminders` : 'Save reminder'}
      </AccentBtn>
    </div>
  )
}

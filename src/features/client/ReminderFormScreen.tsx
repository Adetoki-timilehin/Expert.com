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
import { AccentBtn, Chip, ChipGroup, TextField } from './ClientAtoms'

export default function ReminderFormScreen({
  pets,
  defaultPetId,
  onSave,
}: {
  pets: PetProfile[]
  defaultPetId: string
  onSave: (reminder: Omit<Reminder, 'id'>) => void
}) {
  const [petId, setPetId] = useState(defaultPetId)
  const [type, setType] = useState<ReminderType>('flea-tick')
  const [title, setTitle] = useState(reminderTypes.find((t) => t.id === 'flea-tick')?.defaultTitle ?? '')
  // Once the title is typed by hand, changing the type no longer replaces it
  const [titleEdited, setTitleEdited] = useState(false)
  const [dueDate, setDueDate] = useState(() => toIsoDate(new Date()))
  const [repeat, setRepeat] = useState<ReminderRepeat>('none')

  const ready = title.trim().length > 0 && dueDate !== '' && pets.some((p) => p.id === petId)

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
          <ChipGroup label="Pet">
            {pets.map((pet) => (
              <Chip key={pet.id} label={pet.name} selected={petId === pet.id} onClick={() => setPetId(pet.id)} />
            ))}
          </ChipGroup>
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
        onClick={() => ready && onSave({ petId, type, title: title.trim(), dueDate, repeat })}
        disabled={!ready}
        className="mt-auto"
      >
        Save reminder
      </AccentBtn>
    </div>
  )
}

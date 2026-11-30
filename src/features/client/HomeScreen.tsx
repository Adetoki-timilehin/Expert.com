import { lowestPrice } from '../../data/pets'
import { owner, petAge, sortByDue, type ActivePet, type PetProfile, type Reminder } from '../../data/household'
import { ArrowIcon, ChevronRight, SectionLabel } from './ClientAtoms'
import type { FeedItem } from '../../data/community'
import CommunityCard from './CommunityCard'
import OngoingCard from './OngoingCard'
import PetAvatar from './PetAvatar'
import type { OngoingConsultation } from './ongoingConsultation'
import PetSwitcher from './PetSwitcher'
import ReminderRow from './ReminderRow'

const DUE_SOON_COUNT = 3

export default function HomeScreen({
  pets,
  activePet,
  reminders,
  ongoing,
  onOpenOngoing,
  communityItems,
  onOpenPost,
  onSeeCommunity,
  onSelectPet,
  onAddPet,
  onViewPet,
  onAskExpert,
  onEmergency,
  onDone,
  onSeeAll,
}: {
  pets: PetProfile[]
  // Already resolved by the caller: a pet id when only one pet exists
  activePet: ActivePet
  reminders: Reminder[]
  ongoing: OngoingConsultation | null
  onOpenOngoing: () => void
  // Already picked by the caller (posts about the selected pets' species), shown as given
  communityItems: FeedItem[]
  onOpenPost: (id: string) => void
  onSeeCommunity: () => void
  onSelectPet: (active: ActivePet) => void
  onAddPet: () => void
  onViewPet: (petId: string) => void
  onAskExpert: () => void
  onEmergency: () => void
  onDone: (reminderId: string) => void
  onSeeAll?: () => void
}) {
  const pet = activePet === 'all' ? null : pets.find((p) => p.id === activePet) ?? null
  const dueSoon = sortByDue(reminders.filter((r) => !r.done && (!pet || r.petId === pet.id))).slice(0, DUE_SOON_COUNT)
  const petById = (id: string) => pets.find((p) => p.id === id)

  const askCard = (
    <div className="mb-6">
      <button
        type="button"
        onClick={onAskExpert}
        className="w-full rounded-3xl p-5 text-left bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] transition-colors flex items-center gap-4"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[22px] leading-tight text-white">Ask an expert</span>
          <span className="block text-[12px] mt-1 leading-snug text-white/85">
            Chat or call a vet or pet expert · from £{lowestPrice()}
          </span>
        </span>
        <span className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-white/15">
          <ArrowIcon />
        </span>
      </button>
      <button
        type="button"
        onClick={onEmergency}
        className="min-h-10 mt-1 px-1 text-[12px] font-semibold underline text-[var(--color-slate-400)]"
      >
        Emergency?
      </button>
    </div>
  )

  // Shown whichever pet is selected: there's only one at a time and it shouldn't get lost
  const ongoingCard = ongoing && (
    <section className="mb-6" aria-label="Ongoing">
      <SectionLabel className="mb-2">Ongoing</SectionLabel>
      <OngoingCard ongoing={ongoing} pets={pets} onOpen={onOpenOngoing} />
    </section>
  )

  const community = communityItems.length > 0 && (
    <section className="mb-6" aria-label="From the community">
      <div className="flex items-center justify-between mb-1">
        <SectionLabel>From the community</SectionLabel>
        <button
          type="button"
          onClick={onSeeCommunity}
          className="min-h-10 flex items-center gap-1 text-[12px] font-semibold text-[var(--color-accent-text)]"
        >
          See more
          <ChevronRight />
        </button>
      </div>
      <div className="space-y-3">
        {communityItems.map((item) => (
          <CommunityCard key={item.post.id} item={item} compact onOpen={() => onOpenPost(item.post.id)} />
        ))}
      </div>
    </section>
  )

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="font-display text-[30px] text-[var(--color-slate-100)]">Hi {owner.firstName}</h1>
      </div>

      {pets.length > 1 && (
        <PetSwitcher pets={pets} active={activePet} onSelect={onSelectPet} onAdd={onAddPet} />
      )}

      {pet ? (
        <>
          <button
            type="button"
            onClick={() => onViewPet(pet.id)}
            className="w-full rounded-3xl p-4 mb-6 border flex items-center gap-4 text-left bg-[var(--color-slate-900)] border-[var(--color-slate-700)]"
          >
            <PetAvatar pet={pet} size="lg" decorative />
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-semibold text-[var(--color-slate-100)]">{pet.name}</span>
              <span className="block text-[12px] mt-0.5 text-[var(--color-slate-400)]">
                {[pet.breed, petAge(pet), pet.weightKg ? `${pet.weightKg} kg` : ''].filter(Boolean).join(' · ')}
              </span>
              <span className="block text-[12px] font-semibold mt-2 text-[var(--color-accent-text)]">View profile ›</span>
            </span>
          </button>
          {ongoingCard}
          <DueSoon reminders={dueSoon} petById={petById} showAvatars={false} onDone={onDone} onSeeAll={onSeeAll} />
          {community}
          {askCard}
        </>
      ) : (
        <>
          {askCard}
          {ongoingCard}
          <DueSoon reminders={dueSoon} petById={petById} showAvatars onDone={onDone} onSeeAll={onSeeAll} />
          {community}
        </>
      )}
    </div>
  )
}

function DueSoon({
  reminders,
  petById,
  showAvatars,
  onDone,
  onSeeAll,
}: {
  reminders: Reminder[]
  petById: (id: string) => PetProfile | undefined
  showAvatars: boolean
  onDone: (reminderId: string) => void
  onSeeAll?: () => void
}) {
  return (
    <section className="mb-6" aria-label="Due soon">
      <div className="flex items-center justify-between mb-1">
        <SectionLabel>Due soon</SectionLabel>
        {onSeeAll && (
          <button
            type="button"
            onClick={onSeeAll}
            className="min-h-10 flex items-center gap-1 text-[12px] font-semibold text-[var(--color-accent-text)]"
          >
            See all
            <ChevronRight />
          </button>
        )}
      </div>
      <div
        className="rounded-3xl px-4 border divide-y bg-[var(--color-slate-900)] border-[var(--color-slate-700)] divide-[var(--color-slate-800)]"
      >
        {reminders.length === 0 ? (
          <p className="py-4 text-[12px] text-[var(--color-slate-400)]">Nothing due. You're all caught up.</p>
        ) : (
          reminders.map((reminder) => (
            <ReminderRow
              key={reminder.id}
              reminder={reminder}
              pet={showAvatars ? petById(reminder.petId) : undefined}
              onDone={() => onDone(reminder.id)}
            />
          ))
        )}
      </div>
    </section>
  )
}

import { useRef, useState, type ReactNode } from 'react'
import { owner, type PetProfile } from '../../data/household'
import { findExpertWithTier } from '../../data/pets'
import { ChevronRight, ExpertPhoto, SectionLabel, TierBadge } from './ClientAtoms'
import PetAvatar from './PetAvatar'
import { shrinkPhoto } from './photo'

export default function AccountScreen({
  pets,
  onViewPet,
  onAddPet,
  onHelp,
  photo,
  onPhotoChange,
  favourites,
  onViewExpert,
}: {
  pets: PetProfile[]
  onViewPet: (petId: string) => void
  onAddPet: () => void
  onHelp: () => void
  // The owner's photo ('' for initials), shown on their Community questions and replies
  photo: string
  onPhotoChange: (photo: string) => void
  // Favourite expert names
  favourites: string[]
  onViewExpert: (name: string) => void
}) {
  const fullName = `${owner.firstName} ${owner.lastName}`
  const fileInput = useRef<HTMLInputElement>(null)
  const [photoError, setPhotoError] = useState(false)
  const favouriteExperts = favourites.flatMap((name) => {
    const found = findExpertWithTier(name)
    return found ? [found] : []
  })

  async function choosePhoto(file: File | undefined) {
    if (!file) return
    try {
      onPhotoChange(await shrinkPhoto(file))
      setPhotoError(false)
    } catch {
      setPhotoError(true)
    }
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-28 animate-fade-in">
      <div className="pt-2 pb-5">
        <h1 className="font-display text-[30px] text-[var(--color-slate-100)]">Account</h1>
      </div>

      <div className="rounded-3xl p-4 mb-5 border flex items-center gap-4 bg-[var(--color-slate-900)] border-[var(--color-slate-700)]">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          aria-label={photo ? 'Change your photo' : 'Add your photo'}
          className="relative w-16 h-16 flex-shrink-0"
        >
          {photo ? (
            <img src={photo} alt="" className="w-16 h-16 rounded-full object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="w-16 h-16 rounded-full flex items-center justify-center text-[18px] font-semibold bg-[var(--color-slate-700)] text-[var(--color-slate-200)]"
            >
              {owner.firstName[0]}{owner.lastName[0]}
            </span>
          )}
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full flex items-center justify-center bg-[var(--color-accent)] border-2 border-[var(--color-slate-900)]"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void choosePhoto(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-[var(--color-slate-100)]">{fullName}</p>
          <p className="text-[11px] text-[var(--color-slate-400)]">
            {photo ? 'Shown on your Community posts' : 'Add a photo for your Community posts'}
          </p>
          {photo && (
            <button type="button" onClick={() => onPhotoChange('')} className="min-h-10 text-[11px] font-semibold text-[var(--color-slate-400)]">
              Remove photo
            </button>
          )}
          {photoError && <p role="alert" className="text-[11px] mt-1 text-[var(--color-slate-200)]">That file couldn't be used. Try another photo.</p>}
        </div>
      </div>

      <SectionLabel className="mb-2">Your pets</SectionLabel>
      <Group>
        {pets.map((pet) => (
          <Row key={pet.id} onClick={() => onViewPet(pet.id)}>
            <PetAvatar pet={pet} size="sm" decorative />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-[var(--color-slate-100)]">{pet.name}</span>
              {pet.breed && <span className="block text-[11px] text-[var(--color-slate-400)] truncate">{pet.breed}</span>}
            </span>
            <ChevronRight />
          </Row>
        ))}
        <Row onClick={onAddPet}>
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center border border-dashed flex-shrink-0"
            style={{ borderColor: 'var(--color-slate-600)' }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3v10M3 8h10" stroke="var(--color-slate-400)" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </span>
          <span className="flex-1 text-[13px] font-semibold text-[var(--color-accent-text)]">Add a pet</span>
        </Row>
      </Group>

      <SectionLabel className="mb-2">Favourite experts</SectionLabel>
      <Group>
        {favouriteExperts.length === 0 ? (
          <p className="py-3 text-[12px] leading-relaxed text-[var(--color-slate-400)]">
            Tap an expert's name to see their profile and add them. Favourites are offered your requests first.
          </p>
        ) : (
          favouriteExperts.map(({ expert, tierId }) => (
            <Row key={expert.name} onClick={() => onViewExpert(expert.name)}>
              <ExpertPhoto expert={expert} decorative className="w-8 h-8 rounded-full object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-[var(--color-slate-100)]">{expert.name}</span>
                <span className="block text-[11px] truncate text-[var(--color-slate-400)]">{expert.title}</span>
              </span>
              <TierBadge tierId={tierId} />
              <ChevronRight />
            </Row>
          ))
        )}
      </Group>

      <SectionLabel className="mb-2">Payment</SectionLabel>
      <Group>
        <div className="flex items-center gap-3 py-3">
          <span className="flex-1 text-[13px] font-semibold text-[var(--color-slate-100)]">{owner.paymentCard}</span>
          <span className="text-[11px] text-[var(--color-slate-400)]">Default</span>
        </div>
      </Group>

      <SectionLabel className="mb-2">Support</SectionLabel>
      <Group>
        <Row onClick={onHelp}>
          <span className="flex-1 text-[13px] font-semibold text-[var(--color-slate-100)]">Help &amp; FAQ</span>
          <ChevronRight />
        </Row>
      </Group>
    </div>
  )
}

function Group({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl px-4 mb-5 border divide-y bg-[var(--color-slate-900)] border-[var(--color-slate-700)] divide-[var(--color-slate-800)]">
      {children}
    </div>
  )
}

function Row({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="w-full min-h-14 py-3 flex items-center gap-3 text-left">
      {children}
    </button>
  )
}

import { useState } from 'react'
import { petInitials, type PetProfile } from '../../data/household'

// Distinct initials colours per pet, built only from the existing tokens
const AVATAR_TONES: { background: string; color: string }[] = [
  { background: 'var(--color-accent)', color: 'white' },
  { background: 'var(--color-slate-200)', color: 'var(--color-ground-base)' },
  { background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' },
  { background: 'var(--color-slate-800)', color: 'var(--color-slate-200)' },
]

export const avatarToneCount = AVATAR_TONES.length

const SIZES = {
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-12 h-12 text-[15px]',
  lg: 'w-16 h-16 text-[20px]',
} as const

export default function PetAvatar({
  pet,
  size = 'md',
  decorative = false,
  className = '',
}: {
  pet: Pick<PetProfile, 'name' | 'image' | 'imagePosition' | 'avatarTone'>
  size?: keyof typeof SIZES
  // The name is already shown next to it, so screen readers skip the avatar
  decorative?: boolean
  className?: string
}) {
  // The URL that failed to load, so a new photo gets a fresh try
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const base = `${SIZES[size]} rounded-full flex-shrink-0 ${className}`
  if (pet.image && pet.image !== failedSrc) {
    return (
      <img
        src={pet.image}
        alt={decorative ? '' : pet.name}
        onError={() => setFailedSrc(pet.image)}
        className={`${base} object-cover`}
        style={pet.imagePosition ? { objectPosition: pet.imagePosition } : undefined}
      />
    )
  }
  const tone = AVATAR_TONES[(pet.avatarTone ?? 0) % AVATAR_TONES.length]
  return (
    <div
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : pet.name}
      aria-hidden={decorative || undefined}
      className={`${base} flex items-center justify-center font-semibold`}
      style={tone}
    >
      {petInitials(pet)}
    </div>
  )
}

// ─── Expert demo storage ─────────────────────────────────────────────────────
// Everything the expert demo saves lives under `specialist.expert.`: the application
// (applicationStep, role, evidence, name, title, bio, experience) and the dashboard
// (available, crossTier, seenNotifications, answers, requestState, availabilityHours). Chat messages are
// in memory only and replay from the script.

// Bump when the expert seed data changes, so testers with older saved state get the new seeds
export const EXPERT_SEED_VERSION = '2'
const SEED_VERSION_KEY = 'specialist.expert.seedVersion'

export const EXPERT_KEYS = {
  available: 'specialist.expert.available',
  crossTier: 'specialist.expert.crossTier',
  seenNotifications: 'specialist.expert.seenNotifications',
  answers: 'specialist.expert.answers',
  // Accepted, declined and completed requests, chats and calls, by id
  requestState: 'specialist.expert.requestState',
  // Weekly hours clients can book calls in, Monday first
  availabilityHours: 'specialist.expert.availabilityHours',
}

// Clears everything the expert demo saves, and nothing from the client demo, the Academy,
// the role choice or captured feedback. The seeds come back on the next load.
export function resetExpertDemo() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith('specialist.expert.'))
    .forEach((key) => localStorage.removeItem(key))
}

// Call before reading any expert state
export function ensureExpertSeedVersion() {
  if (localStorage.getItem(SEED_VERSION_KEY) === EXPERT_SEED_VERSION) return
  resetExpertDemo()
  localStorage.setItem(SEED_VERSION_KEY, EXPERT_SEED_VERSION)
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function saveJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

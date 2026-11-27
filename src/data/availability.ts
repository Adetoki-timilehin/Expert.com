export type CallSlot = {
  id: string
  date: Date
  dayLabel: string   // "Monday 27 Oct"
  timeLabel: string  // "9:00 am"
}

// An expert's regular weekly hours: day of the week (0 = Sunday) to time windows in whole
// hours, 24h clock. The demo has no one-off changes; this is all the availability there is.
export type WeeklyHours = Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, { start: number; end: number }[]>>

const SLOT_MINUTES = 30
const DAYS_AHEAD = 7
// The soonest bookable call, so the expert has time to prepare
const MIN_NOTICE_HOURS = 2
// Roughly this share of slots shows as already booked
const BOOKED_SHARE = 0.3

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatTimeLabel(hour: number, mins: number): string {
  const suffix = hour < 12 ? 'am' : 'pm'
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  const m = mins === 0 ? '00' : '30'
  return `${h}:${m} ${suffix}`
}

function formatDayLabel(date: Date): string {
  return `${DAY_NAMES[date.getDay()]} ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`
}

// Small stable hash, so the same slots show as booked every time for the same expert
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

// Free 30-minute slots over the next 7 days from an expert's weekly hours. Some are left out
// as already booked (deterministic per expert and slot), none are in the past, and the first
// is at least 2 hours away. `expertKey` (e.g. the expert's name) varies which ones are booked.
export function generateSlots(hours: WeeklyHours, expertKey: string, now = new Date()): CallSlot[] {
  const earliest = now.getTime() + MIN_NOTICE_HOURS * 3_600_000
  const slots: CallSlot[] = []

  for (let d = 0; d < DAYS_AHEAD; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d)
    const windows = hours[day.getDay() as keyof WeeklyHours] ?? []

    for (const window of windows) {
      for (let minutes = window.start * 60; minutes + SLOT_MINUTES <= window.end * 60; minutes += SLOT_MINUTES) {
        const slotDate = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(minutes / 60), minutes % 60)
        if (slotDate.getTime() < earliest) continue
        if (hash(`${expertKey}|${slotDate.toDateString()}|${minutes}`) < BOOKED_SHARE) continue
        slots.push({
          id: slotDate.toISOString(),
          date: slotDate,
          dayLabel: formatDayLabel(slotDate),
          timeLabel: formatTimeLabel(slotDate.getHours(), slotDate.getMinutes()),
        })
      }
    }
  }

  return slots
}

export function groupSlotsByDay(slots: CallSlot[]): { dayLabel: string; slots: CallSlot[] }[] {
  const map = new Map<string, CallSlot[]>()
  for (const slot of slots) {
    const existing = map.get(slot.dayLabel)
    if (existing) existing.push(slot)
    else map.set(slot.dayLabel, [slot])
  }
  return Array.from(map.entries()).map(([dayLabel, slots]) => ({ dayLabel, slots }))
}

// ─── Cancellation ─────────────────────────────────────────────────────────────

// A call can be cancelled for a full refund until 24 hours before it starts; after that,
// cancelling isn't refunded. There's no rescheduling: cancel and book again.
export const FREE_CANCELLATION_HOURS = 24

export function freeCancellationEnds(start: Date): Date {
  return new Date(start.getTime() - FREE_CANCELLATION_HOURS * 3_600_000)
}

export function canCancelFree(start: Date, now = new Date()): boolean {
  return now.getTime() < freeCancellationEnds(start).getTime()
}

// "Free cancellation until Thursday 2:30 pm" or "Free cancellation has ended"
export function freeCancellationLabel(start: Date, now = new Date()): string {
  if (!canCancelFree(start, now)) return 'Free cancellation has ended'
  const ends = freeCancellationEnds(start)
  return `Free cancellation until ${DAY_NAMES[ends.getDay()]} ${formatTimeLabel(ends.getHours(), ends.getMinutes())}`
}

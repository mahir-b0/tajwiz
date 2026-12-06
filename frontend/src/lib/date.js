// Calendar date in the user's local time zone as YYYY-MM-DD.
// Do not use toISOString() for this: it is UTC, so in Sydney anything
// before 11:00 local would be stamped as the previous day.
// offsetDays uses setDate, so it stays correct across DST changes.
export function localDate(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

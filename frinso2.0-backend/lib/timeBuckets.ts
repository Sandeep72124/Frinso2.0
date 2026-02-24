export function getHourBucket(ts: Date) {
  const d = new Date(ts)
  d.setUTCMinutes(0, 0, 0)
  return d
}

export function getDayBucket(ts: Date) {
  const d = new Date(ts)
  d.setUTCHours(0, 0, 0, 0)
  return d
}

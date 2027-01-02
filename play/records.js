// Take the comparison snapshot before adding the current win. Use the
// local calendar date, including when a deal crosses midnight.
export function bestScores(records, at = Date.now()) {
  const day = new Date(at).toDateString()
  const lifetime = {seconds:Infinity, moves:Infinity}
  const today = {...lifetime}
  for (const r of records) {
    if (!r.won) continue
    const sameDay = new Date(r.date).toDateString() === day
    if (Number.isFinite(r.seconds) && r.seconds >= 0) {
      lifetime.seconds = Math.min(lifetime.seconds, r.seconds)
      if (sameDay) today.seconds = Math.min(today.seconds, r.seconds)
    }
    // Older games may not have a recorded step count.
    if (r.moves > 0) {
      lifetime.moves = Math.min(lifetime.moves, r.moves)
      if (sameDay) today.moves = Math.min(today.moves, r.moves)
    }
  }
  return {lifetime,today}
}

export function winBests(record, previous) {
  const {lifetime,today} = bestScores(previous,record.date)
  function badge(key) {
    if (!record.won) return null
    if (record[key] < lifetime[key]) return 'Lifetime best'
    if (record[key] < today[key]) return "Today's best"
    return null
  }
  return {time:badge('seconds'), steps:record.moves > 0 ? badge('moves') : null}
}

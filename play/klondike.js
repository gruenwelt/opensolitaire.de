// Cards are 0...51 in suit order. Each pile runs from the bottom to the top.
// Piles 0...6 are columns, 7...10 foundations, 11 waste, 12 stock.
export const waste = 11, stock = 12
export const suit = c => Math.floor(c / 13)
export const rank = c => c % 13 + 1
export const red = c => [1, 2].includes(suit(c))
export const won = g => g.piles.slice(7, 11).every(p => p.length === 13)

export function shuffle(items) {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function distribute(deck) {
  const hidden = [0,1,2,3,4,5,6]
  const piles = hidden.map(n => deck.splice(0, n + 1))
  return {piles: [...piles, [], [], [], [], [], deck], hidden, moves: 0}
}

export function legal(g, from, index, to) {
  if (from === to || from < 0 || from >= stock || to < 0 || to >= waste) return false
  const src = g.piles[from], dest = g.piles[to]
  if (index < (g.hidden[from] ?? src.length - 1) || index < 0 || index >= src.length) return false
  const card = src[index]
  if (to >= 7) return from < 7 || from === waste
    ? index === src.length - 1 && suit(card) === to - 7 && rank(card) === dest.length + 1
    : false
  const top = dest.at(-1)
  return dest.length ? red(card) !== red(top) && rank(card) + 1 === rank(top) : rank(card) === 13
}

export function move(g, [from, index, to]) {
  const p = g.piles
  if (from === stock) {
    if (p[stock].length) p[waste].push(p[stock].pop())
    else if (p[waste].length) p[stock] = p[waste].splice(0).reverse()
    else return false
  } else {
    if (!legal(g, from, index, to)) return false
    p[to].push(...p[from].splice(index))
    if (from < 7 && index && index === g.hidden[from]) g.hidden[from]--
  }
  g.moves++
  return true
}

export function tap(g, from, index) {
  if (from === stock) return [stock]
  if (!g.piles[from].length) {
    if (from >= 7) return
    for (const src of [waste,0,1,2,3,4,5,6]) {
      const i = g.hidden[src] ?? g.piles[src].length - 1
      if (legal(g, src, i, from)) return [src, i, from]
    }
    return
  }
  const card = g.piles[from][index]
  for (const to of [7 + suit(card),0,1,2,3,4,5,6]) {
    if (legal(g, from, index, to)) return [from, index, to]
  }
}

const sources = [0,1,2,3,4,5,6,waste]
function foundationMove(g) {
  for (const from of sources) {
    const i = g.piles[from].length - 1
    if (i < 0) continue
    const to = 7 + suit(g.piles[from][i])
    if (legal(g, from, i, to)) return [from, i, to]
  }
}

// Prefer exposing cards. Avoid reversible shifts of a whole visible column.
export function hint(g) {
  const up = foundationMove(g)
  let alternative
  for (const from of sources) {
    const i = g.hidden[from] ?? g.piles[from].length - 1
    for (let to = 0; to < 7; ++to) {
      if (!legal(g, from, i, to)) continue
      if (from < 7 && i > 0) return [from, i, to]
      if (g.piles[to].length || from === waste) alternative ??= [from, i, to]
    }
  }
  return up || alternative || (g.piles[stock].length || g.piles[waste].length ? [stock] : null)
}

// Only take control when the entire finish has been proven on a copy.
export function finishPlan(game) {
  if (game.hidden.some(Boolean)) return []
  const g = structuredClone(game), plan = []
  let draws = 0
  while (!won(g)) {
    const up = foundationMove(g)
    if (up) draws = 0
    else if (++draws > g.piles[stock].length + g.piles[waste].length + 1) return []
    const step = up || [stock]
    if (!move(g, step)) return []
    plan.push(step)
  }
  return plan
}

// A conservative solver for optional winnable deals. Only accept a deal
// after replaying legal moves all the way to four complete foundations.
export function solves(game) {
  const g = structuredClone(game)
  for (let n = 0; n < 360; n++) {
    if (won(g)) return true
    const step = hint(g)
    if (!step || !move(g, step)) return false
  }
  return false
}

export function deal(winnable = false) {
  const cards = Array.from({length: 52}, (_, i) => i)
  for (let n = 0; n < 100; n++) {
    const game = distribute(shuffle(cards))
    if (!winnable || solves(game)) return game
  }
  // Bounded fallback. Distribute ascending rounds across randomly chosen
  // open columns and the draw pile, reversing each stack for play.
  const p = Array.from({length: 13}, () => [])
  for (let r = 0; r < 13; r++) {
    for (const s of shuffle([0,1,2,3])) {
      const dest = shuffle([...sources.slice(0,7), stock]).find(i => p[i].length < (i === stock ? 24 : i + 1))
      p[dest].unshift(s * 13 + r)
    }
  }
  return distribute(p.flat())
}

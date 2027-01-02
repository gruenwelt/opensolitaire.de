// Port of SolitaireCore/BoardLayout.swift and GameView.currentTableauDepth.
// Depth is in card heights. A normal deal leaves space for seven more cards.
const hiddenStep = .10, faceStep = .26, aspect = 1.45
const baseDepth = 1 + 6 * hiddenStep
const nominalDepth = baseDepth + 7 * faceStep
const columns = 7 + 6 * .05

export function tableauDepth({hidden, piles}) {
  return Math.max(1, ...hidden.map((n, i) => {
    const visible = piles[i].length - n
    return n * hiddenStep + (visible ? 1 + (visible - 1) * faceStep : 0)
  }))
}

export function isFoldable(w,h) {
  const ratio = Math.max(w, h) / Math.min(w, h)
  return ratio > 1.18 && ratio < 1.75
}

export function mobileLayout({w, h, viewportHeight = h, currentDepth, phone = true, left = false,
                              leading = 0, trailing = 0, foldable = phone && isFoldable(w,viewportHeight)}) {
  const cover = foldable && Math.min(w, viewportHeight) < 550
  const inner = foldable && !cover
  const tall = viewportHeight > w * 1.25, wide = w > viewportHeight * 1.25
  const sideBar = wide && !cover
  const pad = tall && cover ? 12 : 8
  const gutter = wide && inner ? Math.max(trailing, w * .07) : 0
  const clearance = !tall ? 0 : foldable ? Math.max(2 * trailing, 64) + 15 : Math.max(64, h * .08)
  let byWidth = (w - pad - 12 - gutter) / columns
  if (wide && cover) byWidth = w / (columns + 1)
  else if (sideBar && !inner) byWidth = (w - leading - trailing - 16 - 108 - 10) / columns

  const spare = h - clearance - 81 - byWidth * aspect * (1 + nominalDepth)
  const topSpace = clearance + (phone && tall && !foldable
    ? Math.min(h * .14, Math.max(0, spare - 16)) : 0)
  const chrome = sideBar ? 29 : wide ? 18 : topSpace + 81 + (!phone && w >= 500 ? 18 : 0)
  const depth = Math.max(nominalDepth, currentDepth)
  const byHeight = (h - chrome) / (aspect * (1 + depth))
  // The app reserves 242 points for its minimal toolbar, plus 12 of slack.
  const minimum = sideBar ? 24 : Math.ceil((242 + 12) / columns)
  const width = Math.max(minimum, Math.min(byWidth, byHeight) * (tall && cover ? .98 : 1))
  const height = width * aspect
  const room = h - chrome - height
  const fan = height * depth > room
    ? Math.max(0, (room - height * baseDepth) * faceStep / (depth - baseDepth))
    : height * faceStep

  const gridWidth = width * columns
  let boardLeft = left ? pad : w - 12 - gutter - gridWidth
  if (wide && cover) boardLeft = left ? width : w - gridWidth - width
  else if (sideBar && inner && left) boardLeft += 12
  else if (sideBar && !inner) boardLeft = left ? leading + 8 : w - trailing - 8 - gridWidth
  else if (!sideBar && ((tall && cover) || (!foldable && byHeight < byWidth)))
    boardLeft = pad + (w - pad - 12 - gutter - gridWidth) / 2

  return {width, height, fan, hiddenFan:height * hiddenStep, gap:width * .05,
          row:height + 8, gridWidth, boardLeft, topSpace, wide, cover, inner}
}

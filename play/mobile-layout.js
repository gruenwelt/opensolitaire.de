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

// GameView.topBar, sideColumn and coverLayout, using the icon version of New.
// The timer's rounded title3 and largeTitle fonts have 24 and 41 point lines.
export function mobileControls(layout, {w,h,phone=true,left=false,leading=0,trailing=0,top=0}) {
  const {wide,cover,inner,boardLeft,gridWidth} = layout
  const tablet = !phone && w >= 600
  const size = tablet ? 50 : 44
  const line = tablet ? 41 : 24
  const metrics = {
    size, line, icon:tablet ? 27 : 17, newIcon:tablet ? 25 : 17, timer:tablet ? 34 : 20
  }
  if (!wide) {
    // Drop the status-column clearance first, then use the app's minimal row.
    const inset = (inner || cover) && h > w*1.25
      ? Math.max(0, Math.min(trailing-16, gridWidth-314)) : 0
    return {...metrics, gap:tablet ? 10 : 0, inset, minimal:gridWidth-inset < 286}
  }

  const safe = left ? trailing : leading
  const space = (left ? w-boardLeft-gridWidth : boardLeft) - safe
  const rail = cover ? space : Math.min(space, inner ? 72 : 108)
  const edge = safe + (cover ? 0 : Math.min(8, Math.max(0,space-rail)))
  const newHeight = cover ? size : tablet ? 58 : 48
  let gap = tablet ? 14 : 10
  let timerGap = Math.max(8, Math.min(38, h-10-(tablet ? 358 : 290)))
  const group = line + newHeight + 4*(size+gap)
  let y = 8 + (h-10-group-timerGap)/2
  if (cover) {
    timerGap = 38
    y = 8+76+38
  } else if (inner) {
    const gutter = Math.max(trailing,w*.07)
    y = Math.max(top,2*gutter+15)+64
    timerGap = Math.max(46,h-y-78-group)
  }

  // Browser chrome can leave less height than the native minimum. Spend
  // spare space and gaps before reducing the hit areas on very short screens.
  const room = h-2
  y = Math.max(0,Math.min(y,room-group-timerGap))
  timerGap = Math.max(0,Math.min(timerGap,room-group))
  gap = Math.max(0,Math.min(gap,(room-line-newHeight-4*size)/4))
  const shrink = Math.max(0,(line+newHeight+4*size-room)/5)
  return {...metrics, size:size-shrink, newHeight:newHeight-shrink, newWidth:cover ? size-shrink : rail,
          gap, timerGap, y, rail, edge}
}

import {isFoldable, mobileControls, mobileLayout, tableauDepth} from './mobile-layout.js?v=8'
import {deal, stock, waste, shuffle, tap, move, won, rank, suit, red, hint, finishPlan} from './klondike.js'
import strings from './strings.js?v=11'
import {bestScores,winBests} from './records.js'
import {playEffect,silence} from './effects.js'

const $ = selector => document.querySelector(selector)
const board = $('#board'), dialog = $('dialog'), clock = $('#clock')
const requested = new URLSearchParams(location.search).get('lang')
const lang = Object.hasOwn(strings, requested) ? requested : 'en'
const t = key => strings[lang][key] || key
const local = lang === 'en' ? '../' : '../' + lang + '/'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.title = 'Open Solitaire · ' + t('Play online')
$('#home').href = local
$('#help').href = local + 'support.html'
$('#help').textContent = t('Help and support')
clock.setAttribute('aria-label', t('Elapsed time'))

const icons = {
  play:'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
  stats:'M3 11h4v10H3z M10 3h4v18h-4z M17 7h4v14h-4z',
  settings:'M10 2h4l.6 2.7 2 .9 2.4-1.3 2.7 3-1.4 2.2.6 2.1 2.1 1-.7 3.7-2.7.2-1.4 1.8.4 2.5-3.6 1.6-1.6-2h-2.8l-1.6 2-3.6-1.6.4-2.5-1.4-1.8-2.7-.2L1 12.6l2.1-1 .6-2.1-1.4-2.2 2.7-3 2.4 1.3 2-.9Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  new:'M12 5v14M5 12h14',
  undo:'M9 4 3 10l6 6M4 10h10a7 7 0 0 1 7 7v2',
  hint:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Z M10 21h4'
}
for (const el of document.querySelectorAll('[data-icon]')) {
  const {icon,label} = el.dataset
  if (!el.closest('#tools')) el.title = t(label)
  el.setAttribute('aria-label', t(label))
  el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(icon==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[icon]+'"/></svg><span></span>'
  el.lastChild.textContent = t(label)
}

// No network storage, accounts, or cookies. Private browsing may disable storage.
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('os.'+key)) ?? fallback } catch { return fallback }
}
function write(key, value) {
  try { localStorage.setItem('os.'+key, JSON.stringify(value)) } catch {}
}
const art = ['AceRegatta','CanopyClub','CloudNine','DiamondDive','HeartToHeart','JackOfClubs','KingOfHearts','LuckyPaws','MidnightPeak','Moonlight','NightOwl','PaperFlight','QueenOfDiamonds','QuietHand','ReefShuffle','RoyalFlush','RoyalWings','SecretGarden','TurtleIsland','WildCard']
const deck = read('art', {})
if (!Array.isArray(deck.left) || !deck.left.length) {
  do { deck.left = shuffle(art) } while (deck.left.at(-1) === deck.last)
}
deck.last = deck.left.pop()
write('art', deck)
const illustration = (art.includes(deck.last) ? deck.last : art[0]) + '.webp'
const image = $('#art')
image.sizes = [
  '(orientation:portrait) and (max-height:700px) min(70vw,39dvh)',
  '(orientation:portrait) and (max-width:720px) min(84vw,48dvh,440px)',
  '(max-aspect-ratio:4/5) min(84vw,48dvh,440px)',
  '(orientation:landscape) and (max-height:650px) min(38vw,76dvh)',
  'min(42vw,71dvh,520px)'
].join(', ')
image.srcset = 'art/compact/' + illustration + ' 528w, art/' + illustration + ' 704w'
image.src = 'art/' + illustration

const backs = {
  Classic:['#5856df','#007aff','♠'], Ocean:['#0d8c9e','#04396b','♦'],
  Crimson:['#c72938','#610a1f','♥'], Forest:['#24854d','#053821','♣'],
  Royal:['#7a3dbc','#33126b','♛'], Midnight:['#334057','#0d1221','☾'],
  Lattice:['#0d6b6b','#053040','♣'], Pinstripe:['#1f2e66','#0a0f2e','♠']
}
const prefs = read('prefs', {dark:false,left:false,winnable:false,back:'Classic'})
prefs.sound ??= true
function sound(name) {
  if (prefs.sound) playEffect(name)
}
const records = read('stats', [])
let game, past = [], auto = [], drag, hintTimer, elapsed = 0, since = null
let undos = 0
const elapsedMs = () => elapsed + (since === null ? 0 : performance.now() - since)
const format = seconds => Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0')
function updateTime() { clock.textContent = format(Math.floor(elapsedMs()/1000)) }
function pause() { elapsed = elapsedMs(); since = null }
function resume() {
  if (since === null && game && !won(game) && !document.hidden && !dialog.open) since = performance.now()
}
function save() {
  if (game) write('game', won(game) ? null : {game, past:past.slice(-100), elapsed:elapsedMs(), undos})
}
function applyTheme() {
  document.documentElement.classList.toggle('dark',prefs.dark)
  $('#game').classList.toggle('left',prefs.left)
  const [a,b] = backs[prefs.back] || backs.Classic
  const stripe = 'repeating-linear-gradient(90deg, #fff2 0 1px, transparent 1px 7px),'
  const lattice = stripe.replace('90deg','45deg')+stripe.replace('90deg','-45deg')
  const pattern = prefs.back === 'Pinstripe' ? stripe : prefs.back === 'Lattice' ? lattice : ''
  board.style.setProperty('--back',pattern+'linear-gradient(135deg,'+a+','+b+')')
  $('meta[name=theme-color]').content = prefs.dark ? '#122921' : '#0d5933'
  if (game) render()
}
function record(success) {
  const result = {won:success, seconds:Math.floor(elapsedMs()/1000), moves:game.moves, date:Date.now()}
  const bests = success ? winBests(result,records) : null
  records.push(result)
  write('stats', records)
  return {result,bests}
}
function start(saved) {
  if (!game && !saved) {
    const previous = read('game', null)
    if (previous?.game?.moves) {
      records.push({won:false, seconds:Math.floor(previous.elapsed/1000), moves:previous.game.moves, date:Date.now()})
      write('stats', records)
    }
  }
  if (game && game.moves && !won(game)) record(false)
  game = saved?.game ?? deal(prefs.winnable)
  past = saved?.past ?? []
  undos = Number.isSafeInteger(saved?.undos) && saved.undos > 0 ? saved.undos : 0
  auto = []
  elapsed = saved?.elapsed ?? 0
  since = null
  $('#start').hidden = true
  $('#game').hidden = false
  focusScreen()
  resume()
  render()
  save()
}
function button(label, action, style='') {
  return '<button class="'+style+'" data-action="'+action+'">'+t(label)+'</button>'
}
function focusScreen() {
  const screen = $('#game').hidden ? $('#start h1') : $('#game')
  screen.focus({preventScroll:true})
}
function show(title, html) {
  pause()
  const win = title === 'You won!'
  dialog.classList.toggle('win',win)
  dialog.innerHTML = (win ? winSuits : '')+'<h2 id="heading" tabindex="-1" autofocus>'+t(title)+'</h2>'+html
  // Restore focus to a neutral element on dismissal. Replacing an open
  // dialog's contents (e.g. Stats → Clear history) also needs a focus target.
  if (!dialog.open) {
    focusScreen()
    dialog.showModal()
  }
  $('#heading').focus({preventScroll:true})
  dialog.scrollTop = 0
}
const trophy = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M6 2h12v2h5v2c0 5-2.6 8-7 8.5a7 7 0 0 1-2.6 1.7V19H17a2 2 0 0 1 2 2v1H5v-1a2 2 0 0 1 2-2h3.6v-2.8A7 7 0 0 1 8 14.5C3.6 14 1 11 1 6V4h5zm0 4H3c0 3 1.2 5 3.8 6A24 24 0 0 1 6 6zm12 0c0 2-.3 4.5-.8 6C19.8 11 21 9 21 6z"/></svg>'

function showWin({result,bests}) {
  function metric(label,value,best) {
    const badge = best ? '<span class="best">'+trophy+'<span>'+t(best)+'</span></span>' : ''
    return '<div class="metric"><span>'+t(label)+'</span><strong dir="ltr">'+value+'</strong>'+badge+'</div>'
  }
  const scores = metric('Time',format(result.seconds),bests.time) + metric('Steps',result.moves,bests.steps)
  const chart = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><rect x="1" y="10" width="6" height="12" rx="1.5"/><rect x="9" y="6" width="6" height="16" rx="1.5"/><rect x="17" y="2" width="6" height="20" rx="1.5"/></svg>'
  const actions = '<button data-action="stats">'+chart+t('Stats')+'</button>'+button('New','deal','primary')
  const detail = undos ? '<div class="undos">'+t('Undos')+' <bdi>'+undos+'</bdi></div>' : ''
  show('You won!', '<div class="scores">'+scores+'</div>'+detail+'<div class="pair">'+actions+'</div>')
}

function stats() {
  const wins = records.filter(r=>r.won)
  let streak = 0, best = 0
  for (const r of records) { streak = r.won ? streak+1 : 0; best = Math.max(best,streak) }
  const {lifetime,today} = bestScores(wins)
  function scoreRow(label,score) {
    const time = Number.isFinite(score?.seconds) ? format(score.seconds) : '—'
    const steps = Number.isFinite(score?.moves) && score.moves > 0 ? score.moves : '—'
    return '<tr><th scope="row">'+t(label)+'</th><td><bdi>'+time+'</bdi></td><td>'+steps+'</td></tr>'
  }
  const scores = '<table class="results"><thead><tr><td></td><th scope="col">'+t('Time')+
    '</th><th scope="col">'+t('Steps')+'</th></tr></thead><tbody>'+
    scoreRow('Last game',records.at(-1))+scoreRow("Today's best",today)+scoreRow('Lifetime best',lifetime)+
    '</tbody></table>'
  const rows = [
    ['Played',records.length],['Won',wins.length],
    ['Win rate',records.length ? Math.floor(100*wins.length/records.length)+'%' : '—'],
    ['Current streak',streak],['Best streak',best]
  ]
  show('Stats',scores+rows.map(([k,v])=>'<div class="setting">'+t(k)+'<b>'+v+'</b></div>').join('')+
    button('Done','close','primary')+(records.length ? button('Clear history','clear','danger') : ''))
}
function settings() {
  const controls = [['winnable','Winnable deals'],['dark','Dark mode'],['left','Left-handed layout'],['sound','Sounds']]
  show('Settings',controls.map(([key,label])=>'<label class="setting">'+t(label)+'<input type="checkbox" name="'+key+'" '+(prefs[key]?'checked':'')+'></label>').join('')+
    '<label class="setting">'+t('Card back')+'<select name="back">'+Object.keys(backs).map(name=>'<option value="'+name+'" '+(prefs.back===name?'selected':'')+'>'+t(name)+'</option>').join('')+'</select></label>'+
    '<p>'+t('Browser')+'</p>'+button('Done','close','primary'))
}
dialog.onchange = ({target}) => {
  prefs[target.name] = target.type==='checkbox' ? target.checked : target.value
  if (target.name === 'sound') {
    if (prefs.sound) sound('card')
    else silence()
  }
  write('prefs',prefs)
  applyTheme()
}
dialog.onclose = () => {
  if (dialog.open) return
  if (game && won(game)) {
    game = null
    $('[data-action=resume]')?.remove()
    const play = $('#start [data-action=deal]')
    play.className='primary'
    play.removeAttribute('style')
    $('#start').hidden = false
    $('#game').hidden = true
    focusScreen()
  }
  resume()
}
const suitRow = '<div class="pips" aria-hidden="true">♠ <span>♥</span> ♣ <span>♦</span></div>'
dialog.oncancel = event => {
  if (dialog.querySelector('[data-action=erase]')) {
    event.preventDefault()
    stats()
  }
}
document.addEventListener('click', e => {
  const action = e.target.closest('[data-action]')?.dataset.action
  if (!action) return
  if (action === 'settings') return settings()
  if (action === 'stats') return stats()
  if (action === 'new' || (action === 'deal' && !dialog.open && !game && read('game',null)?.game)) {
    show('New game?', '<p>'+t('Dealing will exit the current game.')+'</p><div class="pair">'+
      button('Back','close')+button('Continue','deal','primary')+'</div>')
    return dialog.insertAdjacentHTML('afterbegin',suitRow)
  }
  if (action === 'clear') return show('Clear history','<div class="pair">'+
    button('Back','stats')+button('Clear history','erase','danger')+'</div>')
  if (action === 'erase') { records.length = 0; write('stats',records); return stats() }
  if (dialog.open) dialog.close()
  if (action === 'deal') start()
  if (action === 'resume') start(read('game',null))
  if (action === 'hint') markHint()
  if (action === 'undo' && past.length && game && !won(game)) {
    auto = []
    game = past.pop()
    undos++
    sound('card')
    render()
    save()
  }
})

const pips = ['♠','♥','♦','♣'], suits = ['Spades','Hearts','Diamonds','Clubs']
// Original filled paths in the same order as the game engine's suits.
const vectorPips = [
  'M16 .6C14.3 .6 13.8 3.9 8.6 8.2C4.8 11.4 1 14.2 1 19.1C1 23.3 4 26.2 8.1 26.2C10.8 26.2 13.1 24.9 14.6 22.8C14.1 26.3 12.6 28.1 10.5 29.8Q9.2 31.4 11.4 31.4H20.6Q22.8 31.4 21.5 29.8C19.4 28.1 17.9 26.3 17.4 22.8C18.9 24.9 21.2 26.2 23.9 26.2C28 26.2 31 23.3 31 19.1C31 14.2 27.2 11.4 23.4 8.2C18.2 3.9 17.7 .6 16 .6Z',
  'M16 30.5C14.3 30.5 .5 20.6 .5 10.7C.5 5.3 4.1 1.5 9 1.5C12.2 1.5 14.7 3.3 16 6C17.3 3.3 19.8 1.5 23 1.5C27.9 1.5 31.5 5.3 31.5 10.7C31.5 20.6 17.7 30.5 16 30.5Z',
  'M14.4 1.1Q16 -1 17.6 1.1L27.8 14.5Q29 16 27.8 17.5L17.6 30.9Q16 33 14.4 30.9L4.2 17.5Q3 16 4.2 14.5Z',
  'M16 1A7.3 7.3 0 0 0 10.4 13A7.3 7.3 0 1 0 14.6 24Q14.2 27 10.7 29.6Q9.2 31.1 11.4 31.1H20.6Q22.8 31.1 21.3 29.6Q17.8 27 17.4 24A7.3 7.3 0 1 0 21.6 13A7.3 7.3 0 0 0 16 1Z'
].map(path => '<svg class="suit" aria-hidden="true" focusable="false" viewBox="0 0 32 32" fill="currentColor"><path d="'+path+'"/></svg>')
const winSuits = '<div class="pips" aria-hidden="true">'+[0,1,3,2].map(i=>vectorPips[i]).join('')+'</div>'
const values = ['','A','2','3','4','5','6','7','8','9','10','J','Q','K']
const nameOf = c => {
  const r = rank(c), value = t(({1:'Ace',11:'Jack',12:'Queen',13:'King'})[r] || values[r])
  const suitName = t(suits[suit(c)])
  return t('%@ of %@').replace('%2$@',suitName).replace('%1$@',value)
    .replace('%@',value).replace('%@',suitName)
}
const mobileScreen = matchMedia('(pointer:coarse), (max-width:999px), (max-width:1100px) and (max-height:550px)')
const table = $('#game')

function mobileGeometry() {
  const style = getComputedStyle(document.documentElement)
  const inset = edge => parseFloat(style.getPropertyValue('--safe-' + edge)) || 0
  const w = document.documentElement.clientWidth
  const h = document.documentElement.clientHeight - inset('top') - inset('bottom')
  const leading = inset('left'), trailing = inset('right')
  // Browser bars can change the viewport's aspect ratio without a change of display.
  const phone = Math.min(screen.width, screen.height) < 700
  const foldable = phone && isFoldable(screen.width,screen.height)
  // In nearly square windows the app leaves no top clearance for the site links.
  const square = w <= h * 1.25 && h <= w * 1.25
  table.classList.toggle('above', w <= h * 1.25)
  const surfaceHeight = square ? h - $('header').offsetHeight : h
  const layout = mobileLayout({w, h:surfaceHeight, leading, trailing, phone, foldable,
    viewportHeight:h,
    currentDepth:tableauDepth(game), left:prefs.left})
  const {gridWidth, boardLeft, topSpace, wide} = layout
  table.style.setProperty('--grid-width',gridWidth+'px')
  // Narrow split views may have less space than the app's usual outer pads.
  table.style.setProperty('--grid-left',Math.max(0,Math.min(boardLeft,w-gridWidth))+'px')
  table.style.setProperty('--bar-top',(8 + topSpace)+'px')
  const controls = mobileControls(layout, {w,h,phone,left:prefs.left,leading,trailing,top:inset('top')})
  table.classList.toggle('minimal', !!controls.minimal)
  table.classList.toggle('near-nav', wide && controls.y < 38)
  for (const [key,value] of Object.entries(controls)) {
    if (typeof value === 'number') table.style.setProperty('--tool-'+key,value+'px')
  }
  return {...layout,offset:0, availableHeight:h}
}

function desktopGeometry() {
  const {width:w, top} = board.getBoundingClientRect()
  const available = Math.max(200,window.innerHeight - top - 14)
  const gap = Math.max(3,Math.floor(w*.009))
  const depth = Math.max(...game.hidden.map((n,i)=>n*.12+Math.max(0,game.piles[i].length-n-1)*.36))
  const fitHeight = Math.min((available-10)/(2.82+depth), available/(2.96+depth))
  const width = Math.min((w-6*gap)/7, Math.max(34,fitHeight))
  const height = width*1.41
  return {width,height,gap,fan:width*.36,hiddenFan:width*.12,
          offset:(w-7*width-6*gap)/2,row:height+Math.max(10,width*.14)}
}

let fan
function render() {
  clearHint()
  updateTime()
  if (!game) return
  const focus = document.activeElement.closest('#board button')
  const focusedPile = focus?.parentNode.dataset.pile
  if (table.hidden) return
  const mobile = mobileScreen.matches
  table.classList.toggle('mobile',mobile)
  const layout = mobile ? mobileGeometry() : desktopGeometry()
  const {width,height,gap,hiddenFan,offset,row} = layout
  fan = layout.fan
  const lastOffset = Math.max(...game.hidden.map((n,i) =>
    n * hiddenFan + Math.max(0,game.piles[i].length - n - 1) * fan))
  const boardHeight = row + height + lastOffset
  const spare = layout.wide ? layout.availableHeight - boardHeight : 0
  table.classList.toggle('tight-cover', Boolean(layout.wide && layout.cover && spare < 20))
  if (layout.wide) {
    // Use the space above shorter stacks for navigation. Keep both links
    // accessible as the tableau grows into the full available height.
    document.documentElement.style.setProperty('--nav-room', Math.max(20,Math.floor(spare))+'px')
  }
  board.style.setProperty('--w',width+'px')
  board.style.setProperty('--h',height+'px')
  board.style.setProperty('--corner',Math.min(11,width*.105)+'px')
  board.style.height = boardHeight+'px'
  const top = prefs.left ? [stock,waste,null,9,10,8,7] : [7,8,10,9,null,waste,stock]
  const symbols = mobile ? vectorPips : pips
  const motif = (backs[prefs.back] || backs.Classic)[2]
  const back = symbols[pips.indexOf(motif)] ?? motif
  board.replaceChildren()
  function pile(i,x,y) {
    if (i===null) return
    const list = game.piles[i], hidden = game.hidden[i] || 0
    const el = document.createElement('div')
    el.className = 'pile'
    el.dataset.pile = i
    el.style.left = (offset + x*(width+gap))+'px'
    el.style.top = y+'px'
    board.append(el)
    function add(index, kind, html, label, top=0) {
      const node = document.createElement(kind==='hidden'?'div':'button')
      node.className = kind==='hidden' ? 'card back' : kind
      node.innerHTML = html
      if (kind==='hidden') node.setAttribute('aria-hidden','true')
      else { node.setAttribute('aria-label',label); node.dataset.index = index }
      node.style.top = top+'px'
      el.append(node)
      return node
    }
    if (i === stock) {
      add(0,list.length?'card back':'slot',list.length?back:'↻',list.length?t('Stock: %lld').replace('%lld',list.length):t('Empty stock'))
      return
    }
    if (!list.length) {
      const foundation = i>=7 && i<waste
      const label = foundation ? t('Empty foundation: %@').replace('%@',t(suits[i-7])) :
        i===waste ? t('Empty waste') : t('Empty column %lld').replace('%lld',i+1)
      add(-1,'slot',foundation?symbols[i-7]:'',label)
      return
    }
    for (let j=i<7?0:list.length-1; j<list.length; ++j) {
      const c = list[j], pip = symbols[suit(c)]
      if (j < hidden) { add(j,'hidden',back,'',j*hiddenFan); continue }
      const label = i<7 ? nameOf(c) : t(i===waste?'Waste: %@':'Foundation: %@').replace('%@',nameOf(c))
      const value = values[rank(c)]
      const face = mobile
        ? '<b class="index"><span>'+value+'</span>'+pip+'</b>'+pip
        : '<b>'+value+' '+pip+'</b><i>'+pip+'</i>'
      add(j,red(c)?'card red':'card',face,label,hidden*hiddenFan+(i<7?(j-hidden)*fan:0))
    }
    el.style.height = (height+hidden*hiddenFan+(i<7?(list.length-hidden-1)*fan:0))+'px'
  }
  top.forEach((i,x)=>pile(i,x,0))
  for(let x=0;x<7;x++) pile(prefs.left?6-x:x,x,row)
  $('[data-action=undo]').disabled = !past.length || won(game)
  if (focus) {
    // Preserve a deliberate keyboard focus, never transfer it to a newly exposed card.
    const same = $('[data-pile="'+focusedPile+'"] button[data-index="'+focus.dataset.index+'"]')
    const stillDrawing = +focusedPile === stock && focus.matches('.back') && same?.matches('.back')
    if (stillDrawing || same?.getAttribute('aria-label') === focus.getAttribute('aria-label')) {
      same.focus({preventScroll:true})
    }
  }
}
function clearHint() {
  clearTimeout(hintTimer)
  $('#message').textContent = ''
  board.querySelectorAll('.mark').forEach(el=>el.classList.remove('mark'))
}
function markHint() {
  clearHint()
  const step = hint(game)
  if (step) {
    const [from,index,to] = step
    $('[data-pile="'+from+'"] [data-index="'+(index??0)+'"]')?.classList.add('mark')
    $('[data-pile="'+to+'"] button:last-child')?.classList.add('mark')
  } else $('#message').textContent = t('No moves')
  hintTimer = setTimeout(clearHint,2500)
}
function apply(step, origin) {
  if (!step || !game || won(game) || auto.length) return
  const before = structuredClone(game)
  if (!move(game,step)) return
  sound(step[0]===stock ? 'draw' : step[2]>=7 ? 'foundation' : 'card')
  past.push(before)
  auto = finishPlan(game)
  advance()
  if (origin && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const dest = step[0]===stock ? (game.piles[waste].length ? waste : stock) : step[2]
    const cards = board.querySelectorAll('[data-pile="'+dest+'"] .card')
    const count = step[0]===stock ? 1 : before.piles[step[0]].length-step[1]
    Array.from(cards).slice(-count).forEach((el,i)=>{
      const rect = el.getBoundingClientRect()
      el.animate([{transform:'translate('+(origin.x-rect.x)+'px,'+(origin.y+i*fan-rect.y)+'px)'},{transform:'none'}],
        {duration:145,easing:'ease-out'})
    })
  }
}
function advance() {
  render()
  save()
  if (won(game)) {
    pause()
    showWin(record(true))
    sound('win')
    return
  }
  if (auto.length) {
    const plan = auto
    setTimeout(()=>{
      if (auto !== plan || !plan.length) return
      do {
        past.push(structuredClone(game))
        move(game,plan.shift())
      } while (plan.length && plan[0][0] === stock)
      if (!won(game)) sound('foundation')
      advance()
    },matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 55)
  }
}
function activateCard(el) {
  const from = Number(el.parentNode.dataset.pile)
  apply(tap(game,from,Number(el.dataset.index)),el.getBoundingClientRect())
}
board.addEventListener('click', e => {
  const el = e.target.closest('button')
  if (el && e.detail===0) activateCard(el)
})
board.onpointerdown = e => {
  const el = e.target.closest('button')
  if (!el || e.button!==0 || !e.isPrimary || auto.length) return
  clearHint()
  board.setPointerCapture(e.pointerId)
  drag = {el, id:e.pointerId,x:e.clientX,y:e.clientY,from:+el.parentNode.dataset.pile,index:+el.dataset.index}
}
board.onpointermove = e => {
  if (!drag || e.pointerId!==drag.id) return
  const {x,y,el,from,index} = drag
  const dx = e.clientX-x, dy = e.clientY-y
  if (!drag.ghost && Math.hypot(dx,dy)>6 && from!==stock && index>=0) {
    const rect = el.getBoundingClientRect()
    const ghost = document.createElement('div')
    ghost.className = 'ghost'
    ghost.style.left = rect.left+'px'
    ghost.style.top = rect.top+'px'
    for(const key of ['--w','--h','--corner']) ghost.style.setProperty(key,board.style.getPropertyValue(key))
    let offset = 0
    for(let n=el;n;n=n.nextElementSibling) {
      const copy = n.cloneNode(true)
      copy.style.top = offset+'px'
      ghost.append(copy)
      n.classList.add('lifted')
      offset += fan
    }
    document.body.append(ghost)
    drag.ghost = ghost
  }
  if (drag.ghost) drag.ghost.style.transform = 'translate('+dx+'px,'+dy+'px)'
}
function cancelDrag() {
  drag?.ghost?.remove()
  board.querySelectorAll('.lifted').forEach(el=>el.classList.remove('lifted'))
  drag = null
}
board.onpointercancel = board.onlostpointercapture = cancelDrag
board.onpointerup = e => {
  if (!drag || drag.id!==e.pointerId) return
  const {el,from,index,ghost,x,y} = drag
  const origin = ghost?.getBoundingClientRect()
  cancelDrag()
  if (!ghost && Math.hypot(x-e.clientX,y-e.clientY)<9) activateCard(el)
  else if (ghost) {
    const pile = document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pile]')
    if (pile) apply([from,index,+pile.dataset.pile],origin)
  }
}
document.addEventListener('keydown', e => {
  if (!game || dialog.open || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
  const key = e.key.toLowerCase()
  if (key === 'h') markHint()
  if (key === 'u') $('[data-action=undo]').click()
  if (key === 'd') activateCard($('[data-pile="12"] button'))
})
window.addEventListener('resize',()=>{cancelDrag();render()})
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) { silence(); pause(); save() } else resume()
})
window.addEventListener('pagehide',()=>{silence();pause();save()})
window.addEventListener('pageshow',resume)
setInterval(updateTime,500)
applyTheme()
const saved = read('game',null)
if (saved?.game?.piles?.length===13 && !won(saved.game)) {
  const dealButton = $('[data-action=deal]')
  dealButton.insertAdjacentHTML('beforebegin',button('Continue','resume','primary'))
  dealButton.className = 'secondary'
  dealButton.style.cssText = 'width:100%;margin-top:12px'
}
$('#start').hidden = false

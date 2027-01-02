import test from 'node:test'
import assert from 'node:assert/strict'
import {mobileControls, mobileLayout, tableauDepth} from '../play/mobile-layout.js'

const near = (a,b) => assert.ok(Math.abs(a-b) < .00001, a+' != '+b)

// Expected widths, heights and face-up offsets from SolitaireCore.BoardLayout.
for (const [name,screen,expected] of [
  ['phone portrait',{w:402,h:874},[52.328767,75.876712,19.727945]],
  ['phone landscape',{w:874,h:402},[58.199407,84.389140,21.941176]],
  ['Duo cover portrait',{w:466,h:678,trailing:118},[52.906850,76.714932,19.945882]],
  ['Duo cover landscape',{w:678,h:466,trailing:118},[69.901701,101.357466,26.352941]],
  ['Duo inner landscape',{w:951,h:669,trailing:100},[99.859572,144.796380,37.647059]],
  ['tablet portrait',{w:768,h:1024,phone:false},[102.465753,148.575342,38.629589]]
]) {
  test(name+' uses the app grid and reserves seven face-up steps',()=>{
    for (const left of [true,false]) for (const currentDepth of [1,1.6,3.42]) {
      const m = mobileLayout({...screen,left,currentDepth})
      near(m.width,expected[0])
      near(m.height,expected[1])
      near(m.fan,expected[2])
      near(m.hiddenFan,m.height*.10)
      near(m.row,m.height+8)
      near(m.gridWidth,7*m.width+6*m.gap)
      near(m.gap,.05*m.width)
    }
  })
}

test('the deepest tableau run sets the scale, ignoring stock and foundations',()=>{
  const game={hidden:[0,0,6,0,0,0,0],piles:[[],Array(13),Array(19),[],[],[],[],Array(13),[],[],[],[],Array(24)]}
  const currentDepth=tableauDepth(game)
  near(currentDepth,4.72)
  const m=mobileLayout({w:874,h:402,currentDepth})
  near(m.width,44.972269)
  near(m.fan,16.954545)
  near(2*m.height+6*m.hiddenFan+12*m.fan,402-29)
})

test('at the minimum card width the app compresses the face-up offsets',()=>{
  const m=mobileLayout({w:568,h:320,currentDepth:9})
  near(m.width,24)
  near(m.fan,7.045297)
  near(m.hiddenFan,3.48)
})

function controls(w,h,options={}) {
  const screen={w,h,currentDepth:1.6,...options}
  return mobileControls(mobileLayout(screen),screen)
}

test('phone portrait uses adjacent icon targets and a semibold title3 timer',()=>{
  const c=controls(390,844)
  assert.deepEqual([c.size,c.icon,c.newIcon,c.timer,c.line,c.gap],[44,17,17,20,24,0])
  assert.equal(c.minimal,false)
  assert.equal(controls(280,640).minimal,true)
  near(controls(466,678,{trailing:118}).inset,72.22)
})

test('phone landscape centers the group and adjusts only the timer gap on shorter phones',()=>{
  for (const left of [false,true]) {
    const c=controls(844,390,{left})
    assert.deepEqual([c.edge,c.newWidth,c.newHeight,c.size,c.gap,c.timerGap,c.y],[8,108,48,44,10,38,35])
    assert.equal(controls(568,320,{left}).timerGap,20)
  }
})

test('Duo cover and inner landscape use their own timer clearances',()=>{
  const cover=controls(678,466)
  assert.deepEqual([cover.y,cover.timerGap,cover.newWidth,cover.newHeight],[122,38,44,44])
  const inner=controls(951,669,{trailing:84})
  assert.deepEqual([inner.y,inner.rail,inner.timerGap],[247,72,56])
})

test('regular tablet controls use the larger timer and icon sizes',()=>{
  const row=controls(820,1180,{phone:false})
  assert.deepEqual([row.timer,row.size,row.icon,row.newIcon,row.gap],[34,50,27,25,10])
  const side=controls(1180,820,{phone:false})
  assert.deepEqual([side.newHeight,side.gap,side.timerGap],[58,14,38])
})

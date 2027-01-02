import test from 'node:test'
import assert from 'node:assert/strict'
import {deal, stock, waste, move, won, legal, hint, tap, finishPlan, solves} from '../play/klondike.js'

const blank = () => ({piles:Array.from({length:13},()=>[]),hidden:Array(7).fill(0),moves:0})
test('every deal has 52 different cards, 24 in stock, and one visible per column',()=>{
  for (const winnable of [true,false]) {
    const game = deal(winnable)
    assert.equal(new Set(game.piles.flat()).size,52)
    assert.equal(game.piles[stock].length,24)
    game.hidden.forEach((n,i)=>assert.equal(n+1,game.piles[i].length))
  }
})
test('draw one, recycle, then draw the same card',()=>{
  const game=deal()
  const initial=game.piles[stock].slice()
  for(let i=0;i<24;i++) assert.ok(move(game,[stock]))
  assert.equal(game.piles[waste].length,24)
  move(game,[stock])
  assert.deepEqual(game.piles[stock],initial)
  assert.equal(game.piles[waste].length,0)
})
test('a descending mixed run can be moved together and exposes one card',()=>{
  const g=blank()
  g.piles[0]=[0,18,4]
  g.hidden[0]=1
  g.piles[1]=[6]
  g.piles[2]=[32]
  assert.equal(legal(g,0,1,2),false)
  assert.equal(legal(g,0,0,7),false)
  assert.ok(move(g,tap(g,0,1)))
  assert.deepEqual(g.piles[1],[6,18,4])
  assert.equal(g.hidden[0],0)
  assert.ok(move(g,[0,0,7]))
  assert.equal(move(g,[7,0,3]),false)
  g.piles[3]=[14]
  assert.ok(move(g,[7,0,3]))
})
test('king to empty column, reject illegal run and wrong suit foundation',()=>{
  const g=blank()
  g.piles[0]=[12,24]
  assert.equal(legal(g,0,1,1),false)
  assert.ok(move(g,[0,0,1]))
  g.piles[waste]=[13]
  assert.equal(move(g,[waste,0,7]),false)
  assert.ok(move(g,[waste,0,8]))
})
test('finish handles draws and never takes over a blocked board',()=>{
  const g=blank()
  g.piles[stock]=[12]
  assert.deepEqual(finishPlan(g),[])
  for(let i=0;i<4;i++) g.piles[i+7]=Array.from({length:12},(_,k)=>13*i+k)
  g.piles[stock]=[12,25,38,51]
  for(const step of finishPlan(g)) assert.ok(move(g,step))
  assert.ok(won(g))
})
test('replay 100 optional winnable games, including auto-finish',()=>{
  for(let i=0;i<100;i++){
    const g=deal(true)
    assert.ok(solves(g))
    while(!won(g) && g.moves<400) {
      const plan=finishPlan(g)
      for (const step of plan.length ? plan : [hint(g)]) assert.ok(move(g,step))
      assert.equal(new Set(g.piles.flat()).size,52)
    }
    assert.ok(won(g))
  }
})

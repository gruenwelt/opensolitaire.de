import test from 'node:test'
import assert from 'node:assert/strict'
import {winBests} from '../play/records.js'
import strings from '../play/strings.js'

const today = new Date(2027,0,2).getTime()
const game = (seconds,moves,date=today,won=true) => ({seconds,moves,date,won})
const daily = "Today's best", lifetime = 'Lifetime best'

test('time and steps can independently beat different records',()=>{
  const past = [game(130,120,today-1),game(180,160)]
  assert.deepEqual(winBests(game(100,140),past),{time:lifetime,steps:daily})
  assert.deepEqual(winBests(game(140,80),past),{time:daily,steps:lifetime})
  assert.deepEqual(winBests(game(200,80),past),{time:null,steps:lifetime})
  assert.deepEqual(winBests(game(100,180),past),{time:lifetime,steps:null})
})
test('first win, ties, abandoned games and missing step counts',()=>{
  const win=game(180,110)
  assert.deepEqual(winBests(win,[game(1,1,today,false)]),{time:lifetime,steps:lifetime})
  assert.deepEqual(winBests(win,[win]),{time:null,steps:null})
  assert.deepEqual(winBests(win,[game(90,0),game(122,undefined)]),{time:null,steps:lifetime})
  assert.equal(winBests(game(10,0),[]).steps,null)
})
test('the local day rolls over at midnight',()=>{
  assert.deepEqual(winBests(game(92,90),[game(89,85,today-1)]),{time:daily,steps:daily})
})
test('every language has result labels and the sound setting',()=>{
  for (const [code,t] of Object.entries(strings))
    for (const label of ['Time','Steps','Undos','Last game',daily,lifetime,'Sounds']) assert.ok(t[label],code+' '+label)
})

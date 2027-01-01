import test from 'node:test'
import assert from 'node:assert/strict'
import {Reactions} from '../src/game/reactions'
import {reactionTrack} from '../src/content/staffReactions'
import {CYTEK_SEATS} from '../src/content/cytekLayout'
import {OFFICE_SEATS} from '../src/content/officeSeats'

test('workers in each office on the chase react from their own department',()=>{
  for(const [x,y,z,speaker] of [[389.2,0,43,'Support'],[414,0,5,'Accounting'],
    [432,.78,54,'Meeting room'],[400,0,5,'HR'],[429,0,21,'Training'],[446,0,36,'Sales']] as const){
    const r=new Reactions()
    r.trigger('vault',{x,y,z},1)
    assert.equal(r.remarkAt(1.2)?.speaker,speaker)
    assert.ok(r.latest?.witnesses?.length)
  }
})

test('the visible pair beside the first landing is startled before the runner passes them',()=>{
  const r=new Reactions(),p={x:0,y:0,z:9.65}
  r.trigger('vault',p,1,{x:0,y:0,z:-6.8})
  const seats=OFFICE_SEATS.filter(s=>s.id<6)
  const tracks=seats.map(s=>reactionTrack(s,seats))
  const poses=tracks.map(track=>track(0,1.24,r.latest))
  const marked=seats.filter((_,i)=>poses[i]?.mark)
  assert.deepEqual(marked.map(s=>s.id),[2,3])
  for(const seat of marked){
    const pose=poses[seats.indexOf(seat)]!
    assert.ok(pose.gasp>.7&&pose.jolt>.7&&pose.raise>.7)
  }
  r.trigger('vault',{...p,z:4.94},1.6,{x:0,y:0,z:-6.8})
  assert.deepEqual(seats.filter((_,i)=>tracks[i](0,1.78,r.latest)?.mark).map(s=>s.id),[4,5])
  const still=tracks[4](0,1.79,r.latest,true)!
  assert.equal(still.mark,1)
  assert.equal(still.raise+still.gasp+still.lean,0)
  assert.equal(tracks[4](0,2.7,r.latest)?.mark,0)
})

test('footsteps and empty rooms stay quiet, witnesses notice stunts and calm down',()=>{
  const r=new Reactions(),p={x:0,y:0,z:9}
  r.trigger('step',p,0)
  r.trigger('land',p,.2)
  r.trigger('yell',{x:118,y:0,z:12},.3)
  r.trigger('vault',{x:259,y:3,z:4},.4)
  assert.equal(r.remarkAt(.6),undefined)
  assert.equal(r.latest,undefined)
  r.trigger('vault',p,1)
  const first=r.remarkAt(1.2)
  assert.equal(first?.speaker,'Coworker')
  r.trigger('slide',p,1.7)
  assert.equal(r.remarkAt(1.8),first)
  r.trigger('yell',p,2.5)
  assert.equal(r.latest?.level,3)
  assert.equal(r.remarkAt(3.2),undefined)
  r.trigger('vault',p,12)
  assert.equal(r.latest?.level,1)
  assert.notEqual(r.remarkAt(12.3)?.line,first?.line)
  r.reset()
  assert.equal(r.remarkAt(12.4),undefined)
  assert.equal(r.latest,undefined)
})

test('office walls block a reaction and a witnessed slide travels down the boardroom table',()=>{
  const r=new Reactions()
  r.trigger('yell',{x:264.7,y:0,z:5},1)
  assert.equal(r.remarkAt(1.4),undefined,'Fadi’s office is separate from reception')
  r.trigger('jump',{x:269,y:0,z:31},2)
  assert.equal(r.remarkAt(2.2),undefined)
  r.trigger('slide',{x:271.6,y:.76,z:31},2.5)
  assert.equal(r.remarkAt(2.7)?.speaker,'Client meeting')
  const reaction=r.latest!
  assert.ok(reaction.tableSlide)
  assert.equal(reaction.witnesses?.length,6)
  const guests=CYTEK_SEATS.filter(s=>s.z===29.57)
  const start=reactionTrack(guests[0]),end=reactionTrack(guests[2])
  assert.ok(start(0,2.82,reaction))
  assert.equal(end(0,2.82,reaction),undefined)
  assert.ok(end(0,3.2,reaction))
  assert.equal(end(0,5,reaction),undefined)
})

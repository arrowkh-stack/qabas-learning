const test = require('node:test');
const assert = require('node:assert/strict');
const {create} = require('../qabas-practice-cycle.js');

const item=(id,content=id)=>({id,content});
const cycle=()=>create(q=>q.content,items=>items.slice());

test('shows each distinct exercise once before starting a differently ordered cycle',()=>{
  const rotation=cycle();
  const pool=[item('a'),item('different-id','a'),item('b'),item('c')];
  assert.deepEqual(Array.from({length:3},()=>rotation.next(pool).id),['a','b','c']);
  const second=Array.from({length:3},()=>rotation.next(pool).id);
  assert.notEqual(second[0],'c');
  assert.notDeepEqual(second,['a','b','c']);
  assert.deepEqual(new Set(second),new Set(['a','b','c']));
});

test('skips a displayed guided example and keeps a singleton in place',()=>{
  const rotation=cycle(), example=item('a');
  rotation.remember(example);
  assert.equal(rotation.next([item('copy','a')]),null);
  assert.equal(rotation.next([example,item('b')]).id,'b');
  assert.equal(rotation.next([example,item('b')]).id,'a');
});

test('drops temporarily excluded review items without losing the current cycle',()=>{
  const rotation=cycle();
  assert.equal(rotation.next([item('a'),item('b'),item('c')]).id,'a');
  assert.equal(rotation.next([item('a'),item('c')]).id,'c');
  assert.equal(rotation.next([item('a'),item('b'),item('c')]).id,'b');
});

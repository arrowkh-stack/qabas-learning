const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const sprite=read('icons/platform.svg');

test('the illustrated sprite has distinct, resolvable artwork and paint references',()=>{
  const ids=[...sprite.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
  const paintRefs=[...sprite.matchAll(/url\(#([^)]*)\)/g)].map(match=>match[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const paint of paintRefs) assert.ok(ids.includes(paint),paint);
  assert.match(sprite,/<symbol id="paper"[\s>]/);
});

test('shared routes point to the local TIMSS artwork and semantic SVG symbols',()=>{
  const context=vm.createContext({URL,document:{
    currentScript:{src:'https://example.invalid/qabas-learning/qabas-icons.js'},
    addEventListener(){}
  }});
  vm.runInContext(read('qabas-icons.js'),context);
  const library=context.QabasIcons;
  assert.equal(library.forRoute('#timss'),'timss');
  assert.match(library.html('timss'),/\/qabas-learning\/icons\/map-timss\.svg/);
  for(const [route,name] of [
    ['#paper-assessment','paper'],['#worksheet-timss8math','paper'],
    ['#grade4-science-bank~chapter=x','bank'],['#simulation-timss4math','simulation'],
    ['#qb-diagnostic-timss8science','diagnostic'],['#progress-transfer~guide','transfer'],
    ['#qb-labs-timss4science','lab'],['./games/bahrain-knowledge-drive.html','race']
  ]){
    assert.equal(library.forRoute(route),name);
    assert.ok(sprite.includes('<symbol id="'+name+'"'));
    assert.ok(library.html(name).includes('icons/platform.svg#'+name+'"'));
  }
});

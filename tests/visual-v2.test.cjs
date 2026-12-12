const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function createDOM(){
 const nodes=new Map();
 const make=tag=>({tag,children:[],attributes:{},classList:{add(){}},setAttribute(key,value){this.attributes[key]=value},addEventListener(){},
 append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},before(el){nodes.set(el.id,el)},remove(){}});
 const document={createElement:make,getElementById:id=>nodes.get(id)||null};
 const context=vm.createContext({document});
 vm.runInContext(read('qabas-roles.js'),context);
 vm.runInContext(read('qabas-visual-v2.js'),context);
 return {V:context.QabasVisualV2,nodes,make};
}
test('role heroes use correct mascot and never duplicate',()=>{
 const {V,nodes,make}=createDOM(),nav=make('nav');
 for(const [role,art] of [['student','welcome'],['teacher','organise'],['parent','family']]){
   V.home(nav,role);assert.equal(nodes.size,1);
   const hero=nodes.get('qv2-role-hero');assert(hero.children[1].src.endsWith('/'+art+'.webp'));
   assert.equal(V.roleImage(role).src,hero.children[1].src);
   assert.equal(V.roleImage(role).loading,'eager');
   assert.equal(hero.children[1].loading,'lazy');
   assert.equal(hero.children[1].alt,'');assert.equal(hero.children[0].children.length,3);
 }
});
test('section headings distinguish course grade and leave active exams free of decoration',()=>{
 const {V,make}=createDOM();
 for(const [route,tone,grade] of [
   ['qb-lessons-timss4math~learn=2-2','learning','4'],
   ['qb-labs-timss8science~review=wave','labs','8'],
   ['grade4-math-bank','assessment','4'],
   ['qb-map-timss8math','progress','8'],
   ['simulation-timss8math',undefined,undefined]
 ]){
   const head=make('header');
   V.heading({querySelector:()=>head},'','qb','student',route);
   assert.equal(head.attributes['data-qv2-tone'],tone,route);
   assert.equal(head.attributes['data-qv2-grade'],grade,route);
 }
});
test('context art matches its purpose and avoids active tests',()=>{
 const {V,make}=createDOM();
 for(const [title,id,role,art] of [
 ['رفيق التعلّم','qb','student','explain'],['تعلّم وأتقن','qb','student','explain'],
 ['مختبرات قَبَس','qb','student','experiment'],['الألعاب التعليمية','games','student','game'],
 ['خريطة أدائي','qb','student','analyse'],['رحلة تقدّم ابني','progress','parent','family'],
 ['رفيق المعلم','teachers','teacher','organise'],['الصف الرابع','timss4','student','welcome'],
 ['الصف الثامن','timss8','student','read'],['الاختبار الإلكتروني','simulation','student',null]]){
   const h=make('div');V.heading({querySelector:()=>h},title,id,role);
   assert.equal(h.children.length,art?1:0,title);
   if(art)assert(h.children[0].src.endsWith('/'+art+'.webp'),title);
 }
});
test('every decorative asset is WebP and precached',()=>{
 const sw=read('service-worker.js');
 const css=read('qabas-visual-v2.css');
 const js=read('qabas-visual-v2.js');
 const names=['icons','mascot','game-stages'].flatMap(dir=>fs.readdirSync(path.join(root,'assets/visual-v2',dir)).filter(x=>x.endsWith('.webp')).map(x=>dir+'/'+x));
 assert(names.includes('mascot/driver.webp')&&names.includes('mascot/treasure.webp'));
 for(const name of names){
  const p='assets/visual-v2/'+name;
  const b=fs.readFileSync(path.join(root,p));
  assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');
  assert(sw.includes('./'+p),name);
 }
 assert(css.includes('@media print'));assert(!/localStorage|sessionStorage|fetch\(|XMLHttpRequest/.test(js));
 const index=read('index.html');assert(index.includes('QabasVisualV2?.heading'));assert(read('qabas-role-ui.js').includes('QabasVisualV2?.home'));
});
test('mascot art is assigned to the outcome and fails closed for unknown purposes',()=>{
 const {V}=createDOM();
 assert.match(V.pose('review'),/mascot\/reviewing\.webp/);
 assert.match(V.pose('retry'),/mascot\/encourage\.webp/);
 assert.match(V.pose('achievement'),/mascot\/celebrate\.webp/);
 assert.equal(V.pose('unknown'),'');
});

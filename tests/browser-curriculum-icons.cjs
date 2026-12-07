const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const registry=require('../qabas-curriculum-icons.js');
const root=path.resolve(__dirname,'..'),mount='/qabas-learning/';
const courses=['timss4math','timss4science','timss8math','timss8science'];
const math4='place-value add-subtract statistics patterns multiply-one-digit multiply-two-digits division plane-shapes spatial-rotation measurement fractions hundred-grid-decimal'.split(' ');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm'};
const server=http.createServer((request,response)=>{
  const {pathname}=new URL(request.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return response.writeHead(404).end();
  response.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});
const out=process.env.QABAS_ICONS_OUT;

async function checkCards(cards,key,expected){
  const actual=await cards.evaluateAll((nodes,key)=>nodes.map(card=>{
    const art=card.querySelector('[data-qabas-art]');
    return {key:card.dataset[key],art:art?.dataset.qabasArt,sheet:art?.dataset.topicSheet,
      vector:art?.classList.contains('qabas-curriculum-art')&&getComputedStyle(art,'::before').content!=='none',
      drawable:art?.getBoundingClientRect().width>0&&art?.getBoundingClientRect().height>0,
      background:art&&getComputedStyle(art).backgroundImage};
  }),key);
  assert(actual.length,key);
  for(const card of actual) {
    assert.equal(card.art,expected(card.key),card.key);
    const sprite=registry.art(card.art);
    assert(card.drawable&&(card.vector||card.background?.includes(sprite
      ? (sprite.sheet==='details'?'qabas-topic-icons.webp':'qabas-curriculum-units.webp')
      : 'qabas-icon-family.webp')),card.art);
    if(sprite) assert.equal(card.sheet,sprite.sheet);
  }
  return actual.length;
}
async function screenshot(page,locator,name){
  if(out) await page.locator(locator).screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
}
async function main(){
  assert.deepEqual(math4,math4.map((_,index)=>registry.chapter('timss4math',index+1)));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+mount;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  const errors=[];
  const catalog={};
  try {
    if(out) fs.mkdirSync(out,{recursive:true});
    for(const [width,height,role] of [[360,780,'student'],[768,1000,'parent'],[1366,940,'teacher']]){
      for(const theme of ['light','dark']){
        const context=await browser.newContext({viewport:{width,height},colorScheme:theme,hasTouch:width<1000,
          reducedMotion:'reduce',serviceWorkers:'block'});
        await context.addInitScript(({role,theme})=>{
          localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
          localStorage.setItem('qabas-appearance',theme);
        },{role,theme});
        const page=await context.newPage();
        page.on('pageerror',error=>errors.push(error.message));
        await page.goto(base);
        const inventory=await page.evaluate(()=>{
          const lists={timss4math:grade4MathLessons,timss8math:math8Lessons,timss4science:grade4ScienceLessons,timss8science:science8Lessons};
          return Object.fromEntries(Object.entries(lists).map(([course,lessons])=>[course,{
            chapters:[...new Set(lessons.map(lesson=>lesson.chapterId))],
            lessons:lessons.map(lesson=>lesson.id),
            skills:qbPathSkills(course).map(({key,label,lessonId,chapterId})=>({key,label,lessonId,chapterId})),
          }]));
        });
        for(const [course,{chapters,lessons,skills}] of Object.entries(inventory)){
          const chapterArt=chapters.map(id=>registry.chapter(course,id));
          assert(chapterArt.every(key=>registry.art(key)),course);
          assert.equal(new Set(chapterArt).size,chapters.length,course);
          assert(lessons.every(id=>registry.lesson(course,id)),course);
          assert(skills.every(skill=>registry.skill(course,skill)),course);
          catalog[course]={chapters:chapters.length,lessons:lessons.length,skills:skills.length};
        }
        let checked=0,experiments=0;
        for(const course of courses){
          const chapterArt=id=>registry.chapter(course,id), lessonArt=id=>registry.lesson(course,id);
          const bank=course.replace(/^timss([48])(math|science)$/,'grade$1-$2-bank');
          await page.goto(base+'#'+bank);
          const chapters=page.locator('#science4Questions [data-bank-chapter]');
          await chapters.first().waitFor();
          checked+=await checkCards(chapters,'bankChapter',chapterArt);
          if(width===1366&&course==='timss4math') await screenshot(page,'#science4Questions > .assessment-curriculum-grid','banks-math4-'+theme);
          for(const chapter of await chapters.all()){
            await chapter.click();
            const lessons=page.locator('#science4LessonCards:visible [data-bank-lesson]');
            checked+=await checkCards(lessons,'bankLesson',lessonArt);
          }
          await page.goto(base+'#qb-diagnostic-'+course);
          const groups=page.locator('#qmdPlanner .qmd-chapter');
          await groups.first().waitFor();
          const art=await groups.evaluateAll(nodes=>nodes.map(group=>[group.dataset.qmdChapter,group.querySelector('summary [data-qabas-art]').dataset.qabasArt]));
          for(const [id,glyph] of art) assert.equal(glyph,chapterArt(id)||'bank');
          await groups.first().locator('summary').click();
          const skills=await groups.first().locator('[data-qmd-skill]').evaluateAll(nodes=>nodes.map(node=>[node.value,node.parentNode.querySelector('[data-qabas-art]')?.dataset.qabasArt]));
          for(const [key,glyph] of skills) assert.equal(glyph,registry.skill(course,inventory[course].skills.find(skill=>skill.key===key)));
          await page.goto(base+'#qb-lessons-'+course);
          const picker=page.locator('#qbLessonSelect + .lesson-picker-menu');
          await picker.locator('summary').click();
          const lessonOptions=await picker.locator('[data-lesson-option]').evaluateAll(nodes=>nodes.map(option=>[option.dataset.lessonOption,option.querySelector('[data-qabas-art]')?.dataset.qabasArt]));
          for(const [key,glyph] of lessonOptions) if(lessonArt(key)) assert.equal(glyph,lessonArt(key));
          for(const term of [1,2]){
            await page.goto(base+'#qb-labs-'+course+'~review=s'+term);
            const cards=page.locator('#qabasLabReview [data-lab-unit]');
            await cards.first().waitFor();
            checked+=await checkCards(cards,'labUnit',chapterArt);
            if(course==='timss4math') await screenshot(page,'#qabasLabReview .q-lab-unit-grid','labs-math4-s'+term+'-'+width+'-'+theme);
            for(const card of await cards.all()){
              await card.click();
              const items=page.locator('#qLabExperiments:visible a.q-lab-card');
              assert(await items.count());
              const illustrated=await items.evaluateAll(nodes=>nodes.filter(node=>
                !!node.getAttribute('href')&&!!node.querySelector('[data-lab-symbol]:not([data-lab-symbol="steps"]),[data-qabas-art]')
              ).length);
              assert.equal(illustrated,await items.count());
              experiments+=illustrated;
            }
          }
        }
        const sizes=await page.evaluate(async()=>Promise.all(['qabas-curriculum-units','qabas-topic-icons'].map(async name=>{
          const pic=new Image();pic.src='icons/'+name+'.webp';await pic.decode();return [pic.naturalWidth,pic.naturalHeight];
        })));
        assert(sizes.every(([width,height])=>width>=600&&height>=400));
        console.log([width,theme,role,checked+' curriculum cards',experiments+' experiment cards'].join(' | '));
        await context.close();
      }
    }
    const context=await browser.newContext();
    await context.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
    const page=await context.newPage();
    await page.goto(base+'#qb-labs-timss4math~review=s2');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:60000});
    const cache=await page.evaluate(async()=>Promise.all(['qabas-curriculum-icons.js','icons/qabas-topic-icons.webp'].map(url=>caches.match(url).then(Boolean))));
    assert(cache.every(Boolean));
    const decimal=page.locator('[data-lab-unit="12"] [data-qabas-art]');
    await decimal.waitFor();
    await context.setOffline(true);
    await page.reload();
    assert.equal(await decimal.getAttribute('data-qabas-art'),'hundred-grid-decimal');
    assert.deepEqual(errors,[]);
    console.log('Offline and inventory:',JSON.stringify(catalog));
  } finally {await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});

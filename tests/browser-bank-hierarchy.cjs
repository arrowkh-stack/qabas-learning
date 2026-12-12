const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..');
const scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const banks={timss4math:'grade4-math-bank',timss4science:'grade4-science-bank',timss8math:'grade8-math-bank',timss8science:'grade8-science-bank'};
const out=process.env.QABAS_BANK_LAYOUT_OUT;

async function auditCurriculum(page,id,semester){
  const failures=await page.evaluate(({id,semester})=>{
    const [prefix]=assessmentBankFields[id];
    const curr=qbCurriculum(id);
    const field=suffix=>document.getElementById(prefix+suffix);
    const chapters=curr.chapters.filter(ch=>ch.semester===semester);
    const list=()=>document.getElementById('science4LessonCards');
    const panel=()=>document.getElementById('science4LessonPanel');
    const set=(name,value)=>{
      field(name).value=value;
      field(name).dispatchEvent(new Event('change',{bubbles:true}));
    };
    const failures=[];
    let lessons=0;
    const check=(pass,description)=>{if(!pass)failures.push(description);};
    const base={...assessmentScopeFromFields(id),chapter:'',lesson:''};
    const expected=(chapter,lesson)=>assessmentScopedPool({...base,chapter,lesson});
    const card=(kind,id)=>document.querySelector('[data-bank-'+kind+'="'+id+'"]');
    const counter=()=>document.querySelector('[data-assessment-selection-count]').textContent;
    const correctCount=(node,pool)=>node.textContent.includes(arNum(assessmentAvailable(pool))+' من الأسئلة');
    check(list().hidden,'lesson cards initially visible');
    check(field('Semester').value===String(semester),'term');
    check([...field('Chapter').options].slice(1).map(o=>o.value).join()===chapters.map(ch=>ch.id).join(),'chapter options and order');
    check([...document.querySelectorAll('[data-bank-chapter]')].map(node=>node.dataset.bankChapter).join()===chapters.map(ch=>ch.id).join(),'chapter cards and order');
    for(const chapter of chapters){
      const key=String(chapter.id);
      const expectedLessons=curr.lessons.filter(item=>String(item.chapterId)===key);
      const chapterCard=card('chapter',key);
      check(chapterCard.querySelector('strong').textContent===chapter.title,key+' chapter title');
      check(chapterCard.querySelector('.qabas-icon-tile').innerHTML&&!chapterCard.querySelector('[data-qabas-art=math]'),key+' chapter icon');
      check(correctCount(chapterCard,expected(key,'')),key+' chapter count');
      chapterCard.click();
      check(field('Chapter').value===key&&!list().hidden&&panel().hidden,key+' chapter selection');
      check(document.querySelectorAll('[data-bank-chapter][aria-expanded=true]').length===1,key+' expanded chapters');
      check([...field('Lesson').options].slice(1).map(o=>o.value).join()===expectedLessons.map(l=>l.id).join(),key+' lesson options');
      for(const lesson of expectedLessons){
        const lessonCard=card('lesson',lesson.id);
        const items=expected(key,lesson.id);
        check(lessonCard.querySelector('strong').textContent===lesson.title,lesson.id+' title');
        check(lessonCard.querySelector('.qabas-icon-tile').innerHTML&&!lessonCard.querySelector('[data-qabas-art=math]'),lesson.id+' icon');
        check(correctCount(lessonCard,items),lesson.id+' count');
        lessonCard.click();
        check(field('Lesson').value===lesson.id&&!panel().hidden,lesson.id+' selected with card');
        const byCard=[...panel().querySelectorAll('[data-bank-question]')].map(q=>q.dataset.bankQuestion);
        check(byCard.join()===items.map(q=>q.id).join(),lesson.id+' exact rendered IDs');
        check(counter().startsWith('الأسئلة المتاحة: '+arNum(assessmentAvailable(items))+' ·'),lesson.id+' count status');
        set('Lesson','');
        set('Lesson',lesson.id);
        const byList=[...panel().querySelectorAll('[data-bank-question]')].map(q=>q.dataset.bankQuestion);
        check(byList.join()===byCard.join()&&card('lesson',lesson.id).getAttribute('aria-expanded')==='true',lesson.id+' menu and card parity');
        lessons++;
      }
    }
    return {failures,chapters:chapters.length,lessons};
  },{id,semester});
  assert.deepEqual(failures.failures,[],id+' semester '+semester);
  return failures;
}
async function geometry(page){
  const problems=await page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    const failures=[];
    const size=element=>element.getBoundingClientRect();
    if(document.scrollingElement.scrollWidth>width+2)failures.push('viewport overflow');
    const fields=[...document.querySelectorAll('.assessment-bank-primary :is(input,select)')].map(field=>size(field.closest('.q-lab-search')||field));
    if(fields.some(field=>Math.abs(field.height-fields[0].height)>1))failures.push('primary field heights');
    for(const list of document.querySelectorAll('.assessment-curriculum-grid')){
      const cards=[...list.children].filter(card=>card.getClientRects().length);
      for(const card of cards){
        const bounds=size(card), label=card.querySelector('.q-lab-card-meta');
        if(bounds.width<44||bounds.height<44||bounds.left<-1||bounds.right>width+1||
          label.scrollWidth>label.clientWidth+1||size(label).bottom>bounds.bottom+1) failures.push(card.textContent.trim());
        if(cards.some(other=>other!==card&&Math.abs(size(other).top-bounds.top)<1&&Math.abs(size(other).height-bounds.height)>1)) failures.push('row card heights');
      }
    }
    return failures;
  });
  assert.deepEqual(problems,[]);
}

async function orderedGrid(grid,columns) {
  const sizes=await grid.evaluate(container=>{
    const bounds=node=>node.getBoundingClientRect();
    const frame=bounds(container);
    const style=getComputedStyle(container);
    return {
      display:style.display,direction:style.direction,columns:style.gridTemplateColumns.split(' ').length,right:frame.right,
      cards:[...container.children].map(node=>{
        const box=bounds(node);
        const offset=selector=>{
          const part=bounds(node.querySelector(selector));
          return [box.right-part.right,part.top-box.top,box.bottom-part.bottom,part.left-box.left];
        };
        return {left:box.left,right:box.right,top:box.top-frame.top,width:box.width,height:box.height,
          icon:offset('.qabas-icon-tile'),title:offset('strong'),
          count:offset('.q-lab-card-meta'),
          arrow:offset('.qabas-card-chevron')};
      })
    };
  });
  assert.equal(sizes.display,'grid');
  assert.equal(sizes.direction,'rtl');
  assert.equal(sizes.columns,columns);
  const [first]=sizes.cards;
  const near=(a,b)=>Math.abs(a-b)<2;
  for(const [index,card] of sizes.cards.entries()){
    const rowStart=sizes.cards[index-index%columns];
    assert.ok(near(card.width,first.width)&&near(card.height,first.height),'equal card dimensions');
    assert.ok(near(rowStart.right,sizes.right),'partial rows also start at the right edge');
    assert.ok(near(card.top,rowStart.top),'row placement');
    if(index%columns)assert.ok(card.right<sizes.cards[index-1].left,'right-to-left card order and row gap');
    else if(index)assert.ok(card.top>sizes.cards[index-1].top+first.height,'column gap between rows');
    assert.ok(near(card.title[1],first.title[1])&&near(card.count[2],first.count[2]),'title and count alignment');
    assert.ok(card.icon.every((value,i)=>near(value,first.icon[i])),'icon alignment');
    assert.ok(near(card.arrow[0],first.arrow[0]),'arrow placement');
    assert.ok(Math.abs(card.icon[0]-card.icon[3])<2,'icon is horizontally centered');
  }
  return sizes.cards.map(({left,right,top,width,height})=>({left,right,top,width,height}));
}

async function assessmentActions(page,id) {
  const primary=page.locator('.assessment-bank-primary');
  const selection=await page.evaluate(id=>{
    const scope=assessmentScopeFromFields(id);
    const q=assessmentScopedPool(scope,'simulation').find(item=>
      item.lessonId&&assessmentBankLessons(scope).some(lesson=>lesson.id===item.lessonId));
    return {lesson:q.lessonId,chapter:String(q.chapterId)};
  },id);
  await primary.locator('[id$=Lesson]').selectOption(selection.lesson);
  assert.equal(await primary.locator('[id$=Chapter]').inputValue(),selection.chapter);
  const customization=page.locator('.assessment-customization');
  await customization.locator('summary').click();
  await page.locator('#grade4QuestionLimit').selectOption('1');
  const actions=page.locator('.grade4-scope-actions');
  for(const [label,mode] of [['الاختبار الورقي','test'],['إنشاء ورقة عمل','practice'],['الاختبار الإلكتروني','simulation']]){
    await actions.getByRole('button',{name:label,exact:true}).click();
    if(mode==='simulation'){
      await page.locator('#challengeBody .challenge-counter').waitFor();
      assert.deepEqual(await page.evaluate(()=>challengeState.questions.map(q=>q.lessonId)),[selection.lesson]);
    }else{
      await page.locator('.worksheet-page .worksheet-question').first().waitFor();
      assert.equal(await page.locator('.worksheet').getAttribute('data-document'),mode);
      assert.deepEqual(await page.evaluate(()=>reportPaperQuestions.map(q=>q.lessonId)),[selection.lesson]);
      assert.equal(await page.locator('.worksheet-key .worksheet-question').count(),1);
      await page.goBack();
      assert.equal(await primary.locator('[id$=Lesson]').inputValue(),selection.lesson);
      assert.equal(await page.locator('#grade4QuestionLimit').inputValue(),'1');
    }
  }
}

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const audits=[];
  try{
    for(const [width,height,theme,role,columns] of [[390,844,'dark','student',2],[390,844,'light','student',2],
      [768,1024,'light','parent',2],[768,1024,'dark','parent',2],[1280,900,'dark','teacher',3],[1280,900,'light','teacher',3],
      [320,700,'light','teacher',2],[844,390,'dark','parent',2],[1920,1080,'light','student',3]]){
      if(process.env.QABAS_BANK_WIDTH&&width!==Number(process.env.QABAS_BANK_WIDTH))continue;
      const context=await browser.newContext({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
      await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
      await context.addInitScript(({theme,role})=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
        localStorage.setItem('qabas-appearance',theme);
      },{theme,role});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      for(const [id,bank] of Object.entries(banks)){
        await page.goto(base+'?bank='+id+'#'+bank+'~term=0',{waitUntil:'domcontentloaded'});
        const primary=page.locator('.assessment-bank-primary');
        await primary.waitFor({timeout:8000}).catch(async error=>{
          const detail=(await page.locator('#detailView').textContent({timeout:3000})||'').trim().slice(0,260);
          if(out)await page.screenshot({path:path.join(out,'failed-'+id+'-'+width+'-'+theme+'.png')});
          throw Error(id+' at '+width+' '+page.url()+' '+errors.join(' ')+' | '+detail+' | '+error.message);
        });
        assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
        const customization=page.locator('.assessment-customization');
        assert.equal(await customization.getAttribute('open'),null);
        assert.equal(await customization.locator('select').count(),3);
        assert.deepEqual(await primary.locator('label').evaluateAll(labels=>labels.map(label=>label.firstChild.textContent.trim())),
          ['الفصل الدراسي','الفصل في الكتاب','الدرس','البحث في الأسئلة']);
        assert.equal(await page.locator('.grade4-scope-actions > button').count(),3);
        assert.ok(await page.getByRole('button',{name:'تشخيص مهارة أو عدة مهارات'}).isVisible());
        if(width===1280&&theme==='dark'){
          for(const semester of [1,2]){
            await primary.locator('[id$=Semester]').selectOption(String(semester));
            await page.waitForURL(url=>id.includes('4')?url.hash.includes('-s'+semester):url.hash.includes('term='+semester));
            const result=await auditCurriculum(page,id,semester);
            audits.push({id,semester,...result});
            if(semester===1){
              await customization.locator('summary').click();
              await customization.locator('[id$=Cognitive]').selectOption('المعرفة');
              await customization.locator('[data-assessment-filter=origin]').selectOption('practice');
              await primary.locator('input').fill('qabas-no-match-012345');
              assert.ok(await page.locator('#grade4QuestionLimit').isDisabled());
              assert.equal(await page.locator('[data-assessment-selection-count]').innerText(),'الأسئلة المتاحة: ٠ · الأسئلة المحددة: ٠');
              await primary.locator('input').fill('');
            }else{
              assert.equal(await customization.locator('[data-assessment-filter=origin]').inputValue(),'practice');
              assert.equal(await customization.locator('[id$=Cognitive]').inputValue(),'المعرفة');
            }
          }
          await page.getByRole('button',{name:'إعادة ضبط البحث'}).click();
          await page.waitForURL(url=>url.hash==="#"+bank||/term=0/.test(url.hash));
          await page.waitForFunction(()=>document.querySelector('.assessment-bank-primary [id$=Semester]')?.value==='0'&&
            document.querySelector('.assessment-bank-primary [id$=Chapter]')?.value==='');
          assert.equal(await primary.locator('[id$=Chapter]').inputValue(),'');
          assert.equal(await primary.locator('[id$=Lesson]').inputValue(),'');
          assert.equal(await customization.locator('[data-assessment-filter=origin]').inputValue(),'');
          assert.equal(await customization.getAttribute('open'),null);
        }
        const grid=page.locator('#science4Questions > .assessment-curriculum-grid');
        if(out&&[390,768,1280].includes(width)){
          await primary.locator('[id$=Semester]').selectOption('1');
          await page.waitForFunction(()=>document.querySelector('.assessment-bank-primary [id$=Semester]')?.value==='1'&&
            document.querySelectorAll('[data-bank-chapter]').length<=6);
          await grid.screenshot({path:path.join(out,id+'-chapters-'+width+'-'+theme+'.png'),animations:'disabled'});
        }
        const positions=await orderedGrid(grid,columns);
        const chapter=page.locator('[data-bank-chapter]').first();
        await chapter.press('Enter');
        assert.deepEqual(await orderedGrid(grid,columns),positions,'opening a chapter preserves its grid');
        const lessonGrid=page.locator('#science4LessonCards .assessment-curriculum-grid');
        await orderedGrid(lessonGrid,columns);
        if(out&&[390,768,1280].includes(width)){
          await lessonGrid.screenshot({path:path.join(out,id+'-lessons-'+width+'-'+theme+'.png'),animations:'disabled'});
        }
        const lesson=page.locator('[data-bank-lesson]').first();
        await lesson.click();
        await page.locator('#science4LessonPanel').waitFor();
        await geometry(page);
        if(out&&[390,768,1280].includes(width)){
          await page.locator('.assessment-bank').screenshot({path:path.join(out,id+'-filters-'+width+'-'+theme+'.png'),animations:'disabled'});
          await page.locator('#science4Questions').scrollIntoViewIfNeeded();
          await page.screenshot({path:path.join(out,id+'-'+width+'-'+theme+'.png'),animations:'disabled'});
        }
        await page.locator('[data-close-topic]').click();
        assert.ok(await page.locator('#science4LessonPanel').isHidden());
        await chapter.click();
        assert.ok(await page.locator('#science4LessonCards').isHidden());
        if(width===1280&&theme==='dark')await assessmentActions(page,id);
      }
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(width+'x'+height+' '+role+' '+theme+' · four banks');
    }
    console.log(JSON.stringify(audits));
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);server.close();process.exitCode=1;});

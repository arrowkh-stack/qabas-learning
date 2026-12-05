const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),mount='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
const server=http.createServer((request,response)=>{
  const url=new URL(request.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(url.pathname.slice(mount.length))||'index.html');
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
    response.writeHead(404).end();return;
  }
  response.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+mount+'index.html';
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const inventory=JSON.parse(fs.readFileSync(path.join(root,'docs/question-source-audit/SOURCE_FILES_INVENTORY.json'),'utf8'));
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'teacher'})));
    await page.goto(base+'#grade4-math-bank');
    const results=await page.evaluate(()=>{
      const fixture=QabasEducationalSources.reviewedBatch;
      const byId=QabasEducationalSources.byQuestionId;
      const report={items:[],duplicates:[],diagnostics:[]};
      for(const [path,rows] of Object.entries(fixture)){
        const all=assessmentScopedPool({path,semester:0},'worksheet');
        const original=assessmentScopedPool({path,semester:0,origin:'original'},'worksheet');
        const authored=assessmentScopedPool({path,semester:0,origin:'practice'},'worksheet');
        const electronic=assessmentScopedPool({path,semester:0},'simulation');
        for(const item of rows){
          const q=all.find(q=>q.id===item.id), compound=assessmentCompound(q);
          const cases=[];
          if(!q.paperOnly && !compound && q.options) {
            const rotated=math4OrderChoices(q,q.options.map((_,i)=>(i+1)%q.options.length));
            cases.push(rotated.options[rotated.answer]===q.options[q.answer],
              diagItem(rotated,rotated.answer,0).status==='correct');
          } else if(!q.paperOnly && compound) {
            const answers=compound.parts.map(part=>part.options?.length?part.key:part.key??String(part.number));
            const result=diagItem(q,answers,0);
            cases.push(result.status==='correct',result.parts.length===compound.parts.length);
          } else if(q.answerRule) {
            const [kind,...key]=q.answerRule;
            const value=kind==='card-expression'?key[1].join(key[0]):
              kind==='list'?key.join('،'):kind==='g8-choices'?key.join('؛'):
              kind==='distinct-rounding-interval'?'١٣٥، ١٤٠':key[0];
            cases.push(math4Check(q.answerRule,value),!math4Check(q.answerRule,'١'));
          } else if(!q.paperOnly && q.sourceRubric) {
            cases.push(gradeOpenAnswer(q,q.sourceRubric.forms.split('|')[0]).status==='correct',
              gradeOpenAnswer(q,q.sourceRubric.wrong.split('|')[0]).status==='wrong');
          }
          const rendered=printWorksheetQuestion(q,0,false), key=printWorksheetQuestion(q,0,true);
          const references=byId[q.id];
          const training=references.some(ref=>['timss4math-01','timss4math-04','timss8math-01','timss8math-02'].includes(ref.fileId)&&
            ['direct','reference','duplicate-source'].includes(ref.relationship));
          report.items.push({id:q.id,original:original.includes(q),authored:authored.includes(q),training,
            official:!!QabasQuestionSources.verifiedPublication(q),
            electronic:electronic.includes(q),paperOnly:!!q.paperOnly,cases,
            assets:[q.sourceGraph?.src,q.sourceQuestionImage].filter(Boolean),references,
            printed:rendered.includes('data-question="'+q.id+'"')&&key.includes('data-question="'+q.id+'"')});
        }
        const selected=original.find(q=>q.lessonId && electronic.includes(q));
        const skill=QabasMastery.skill(selected);
        const origin='original', check=QabasDiagnostics.read(path,new URLSearchParams({origin,skills:JSON.stringify([skill])}).toString());
        const diagnostic=QabasDiagnostics.questions(check,'simulation');
        report.diagnostics.push({path,count:diagnostic.length,allOriginal:diagnostic.every(q=>QabasQuestionSources.matches(q,origin))});
      }
      for(const decision of QabasEducationalSources.duplicateDecisions){
        const path=decision.bank || 'timss4math';
        const all=assessmentScopedPool({path,semester:0},'worksheet');
        const current=all.find(q=>q.id===decision.retainedId);
        const legacy=decision.previousId&&qbQuestion(path,decision.previousId);
        report.duplicates.push({id:decision.retainedId,linked:QabasQuestionSources.educationalReferences(current)
          .some(r=>r.fileId===decision.fileId&&r.page===decision.page&&r.number===decision.number),
          archived:!!decision.previousId,legacyOkay:!!legacy&&legacy.duplicateOf===current.id&&!all.includes(legacy)});
      }
      const range=['distinct-rounding-interval','135','145'];
      report.interval=[math4Check(range,'١٣٥، ١٤٤٫٩'),math4Check(range,'۱۳۸، ۱۴۲'),math4Check(range,'139,140'),
        !math4Check(range,'١٣٥، ١٤٥'),!math4Check(range,'١٣٧، ١٣٧'),!math4Check(range,'١٣٤٫٩، ١٤٤')];
      const grade7Questions=assessmentScopedPool({path:'timss8science',semester:0,origin:'original'},'worksheet');
      report.grade7=grade7Questions.flatMap(q=>QabasQuestionSources.educationalReferences(q)
        .filter(row=>row.fileId==='timss8science-01'&&row.relationship==='direct')
        .map(row=>row.page+'-'+row.number));
      return report;
    });
    const bounds=new Map(inventory.files.map(file=>[file.id,file.pageCount]));
    assert.equal(new Set(results.items.map(row=>row.id)).size,results.items.length);
    for(const row of results.items){
      assert(row.original===!row.training&&row.authored===row.training&&!row.official&&row.printed,row.id);
      assert.equal(row.electronic,!row.paperOnly,row.id);
      assert(row.cases.every(Boolean),row.id+' correction');
      for(const ref of row.references) assert(ref.page>0&&ref.page<=bounds.get(ref.fileId),row.id+' provenance');
      for(const asset of row.assets) assert(fs.statSync(path.join(root,asset)).size>0,row.id+' media');
    }
    assert(results.interval.every(Boolean));
    assert.equal(results.grade7.length,48);
    assert.equal(new Set(results.grade7).size,48);
    for(const row of results.duplicates) assert(row.linked&&(!row.archived||row.legacyOkay),row.id);
    for(const row of results.diagnostics) assert(row.count>0&&row.allOriginal,row.path);
    await page.goto(base+'#qb-diagnostic-timss4math~origin=original');
    assert.equal(await page.locator('#qmdSource').inputValue(),'original');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.QABAS_SOURCE_PDF_OUT){
      const output=path.resolve(process.env.QABAS_SOURCE_PDF_OUT);
      fs.mkdirSync(output,{recursive:true});
      for(const [bank,search,fixture,origin='original'] of [
        ['timss4math','سألت ليال','juice-survey','practice'],['timss4science','تم ربط وشاح'],
        ['timss8math','إلى أي قيمة يشير المؤشر','meter','practice'],['timss8science','أمامك أربعة عناصر'],
        ['timss4math','مع فريد ٨ بطاقات','card-exchange','practice'],
        ['timss4science','أي مصباح سوف يضيء','light-bulbs'],
        ['timss8science','يوضح الشكل طبقات الأرض','earth-layers'],
        ['timss4math','آلة عدد تأخذ العدد المدخل','number-machine','practice'],
        ['timss4math','أعداد أربعة أنواع من الأشجار','tree-data','practice'],
        ['timss4science','ما الجزء الذي يوجد في الخلية النباتية','plant-cell'],
        ['timss4science','في هرم الطاقة الموضّح','textbook-energy-pyramid'],
      ]){
        await page.goto(base+'#worksheet-'+bank+'~term=0&origin='+origin+'&count=1&search='+encodeURIComponent(search));
        const sourceItem=page.locator('.worksheet li[data-question^="'+bank+'-"]').filter({hasText:search});
        await sourceItem.first().waitFor();
        await page.waitForFunction(()=>[...document.querySelectorAll('.worksheet img')]
          .every(image=>image.complete&&image.naturalWidth>0));
        await page.evaluate(()=>document.fonts.ready);
        await page.pdf({path:path.join(output,`${bank}-${fixture||'original'}.pdf`),preferCSSPageSize:true,printBackground:true});
      }
    }
    assert.deepEqual(errors,[]);
    console.log(`${results.items.length} source items, ${results.duplicates.length} source matches, four diagnostics, provenance, media, grading and paper eligibility passed.`);
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());

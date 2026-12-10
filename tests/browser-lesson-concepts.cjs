const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..');
const scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});

const {lessons}=require('../docs/curriculum-icon-audit.json');
const variants=[
  {width:390,height:844,colorScheme:'light'},
  {width:768,height:1024,colorScheme:'dark'},
  {width:1366,height:900,colorScheme:'light'}
];
const route=(course,id)=>'#qb-lessons-'+course+'~lesson='+id+'&tool=concept';
const review='[data-companion-review]';
const terms=review+' dt';
async function checkGroup(browser,base,group,index) {
  const {colorScheme,...viewport}=variants[index];
  const context=await browser.newContext({viewport,colorScheme,serviceWorkers:'block'});
  await context.addInitScript(theme=>{
    localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
    localStorage.setItem('qabas-appearance',theme);
  },colorScheme);
  const page=await context.newPage();
  try{
    for(const {path:course,lesson:id,lessonTitle} of group) {
      const data=require('../lesson-summaries/'+course+'/'+id+'.json');
      await page.goto(base+route(course,id),{waitUntil:'domcontentloaded'});
      await page.locator(review+' summary').first().click();
      await page.locator(terms).first().waitFor();
      assert.equal(await page.locator('#qbJourney .qb-companion-heading h3').textContent(),lessonTitle);
      assert.deepEqual(await page.locator(terms).allTextContents(),(data.reviewTerms??data.terms).map(([title])=>title),course+'/'+id);
      assert.deepEqual(await page.locator(review+' dd').allTextContents(),(data.reviewTerms??data.terms).map(([,definition])=>definition));
      assert((await page.locator('.qb-concept-source').textContent()).includes(data.references.student.pages));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      const contrast=await page.locator(review+' dd').first().evaluate(node=>{
        const luminance=color=>color.match(/[\d.]+/g).slice(0,3).map(value=>Number(value)/255)
          .map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4)
          .reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
        const ink=luminance(getComputedStyle(node).color);
        const paper=luminance(getComputedStyle(node.parentElement).backgroundColor);
        return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05);
      });
      assert(contrast>=4.5,course+'/'+id+' concept definition contrast '+contrast);
      if(process.env.QABAS_CONCEPT_OUT&&id==='1-1') {
        await page.locator(review).screenshot({path:path.join(process.env.QABAS_CONCEPT_OUT,course+'-'+viewport.width+'.png')});
      }
    }
  }finally{await context.close()}
  return group.length;
}

async function wrongLesson(browser,base){
  const page=await browser.newPage();
  try{
    await page.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
    const routePattern='**/lesson-summaries/timss4science/1-1.json?*';
    await page.route(routePattern,intercept=>intercept.fulfill({
      json:require('../lesson-summaries/timss4science/1-2.json')
    }));
    await page.goto(base+route('timss4science','1-1'));
    await page.getByText('تعذّر تحميل مفاهيم هذا الدرس.',{exact:false}).waitFor({state:'attached'});
    assert.equal(await page.locator(terms).count(),0);
    await page.unroute(routePattern);
    await page.locator(review+' summary').first().click();
    await page.locator(terms).first().waitFor();
    assert.equal(await page.locator(terms).first().textContent(),'الخلية');
    await page.goto(base+route('timss4science','1-2'));
    await page.locator(review+' summary').first().click();
    await page.locator(terms).first().waitFor();
    assert(!((await page.locator(terms).allTextContents()).includes('الخلية')));
  }finally{await page.close();}
}

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  try {
    const groups=variants.map((_,i)=>lessons.filter((_,j)=>j%variants.length===i));
    const totals=await Promise.all(groups.map((group,i)=>checkGroup(browser,base,group,i)));
    await wrongLesson(browser,base);
    console.log(JSON.stringify({total:totals.reduce((a,b)=>a+b,0),totals,rejectedCrossLessonAndRetried:true}));
  } finally { await browser.close();server.closeAllConnections();server.close(); }
}

main().catch(error=>{console.error(error);process.exitCode=1;});
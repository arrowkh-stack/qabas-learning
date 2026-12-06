const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const root=path.join(__dirname,'..');
const ignored=new Set(['.git','docs','tests','vendor','node_modules']);

function* sources(directory=root){
  for(const item of fs.readdirSync(directory,{withFileTypes:true})){
    if(ignored.has(item.name)||item.name.startsWith('.'))continue;
    const file=path.join(directory,item.name);
    if(item.isDirectory())yield* sources(file);
    else if(/\.(?:html|js|mjs)$/u.test(file))yield file;
  }
}

test('only the shared footer can render a report entry point',()=>{
  const report=path.join(root,'qabas-report.js');
  const central=fs.readFileSync(report,'utf8');
  assert.equal((central.match(/<button[^>]+data-qreport\b/gu)||[]).length,1);
  assert.match(central,/footer\.before\(section\)/u);
  for(const file of sources()){
    if(file===report)continue;
    const code=fs.readFileSync(file,'utf8');
    const relative=path.relative(root,file);
    assert.doesNotMatch(code,/\bdata-qreport\b|(?:href\s*=\s*["']#issue\b)|\[\s*['"]issue['"]\s*,/u,relative);
    assert.doesNotMatch(code,/(?:learningBox|actionButton|routeCards)\s*\(\s*['"](?:أبلغ|الإبلاغ عن|واجهت مشكلة)|أبلغ عن سؤال أو رابط/u,relative);
    if(/\.html$/u.test(file)){
      assert.equal((code.match(/<script[^>]+src="[^"]*\/qabas-report\.js(?:\?[^"]+)?"[^>]*>/gu)||[]).length,1,relative);
      assert.equal((code.match(/<footer\s+class="qabas-site-footer"/gu)||[]).length,1,relative);
    }
  }
});

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const vm=require('node:vm');

const page=vm.createContext({
  URL,window:{addEventListener(){}},
  document:{currentScript:{src:'https://example.test/qabas-print.js'},documentElement:{style:{setProperty(){}}}}
});
for(const file of ['qabas-text.js','qabas-print.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),page);
}
const report=page.QabasPrint;

test('semantic report table columns color both headers and data and distinguish zero from missing',()=>{
  const table=report.table('نتائج',['المهارة','عدد البنود','صحيحة','خاطئة','جزئية','بلا إجابة','النقاط'],
    [['المهارة أ','٤',0,'١','١','٢',null],['المهارة ب','٢','٠','٠','٠','٠',{html:'غير متاح',appearance:'empty'}]],
    '',[null,'info','correct','wrong','partial','empty','info']);
  for(const tone of ['info','correct','wrong','partial','empty']){
    assert.match(table,new RegExp('<th scope="col" data-report-tone="'+tone+'">'));
    assert.match(table,new RegExp('<td data-report-tone="'+tone+'">'));
  }
  assert.match(table,/<td data-report-tone="correct">0<\/td>/);
  assert.match(table,/<td data-report-tone="empty">—<\/td>/);
  assert.match(table,/<td data-report-tone="empty">غير متاح<\/td>/);
  assert.doesNotMatch(report.table('سجل',['اسم'],[['قيمة']]),/data-report-tone/);
});

test('formats and isolates elapsed times, including the transition at one hour',()=>{
  const examples=[[2,'٠٠:٠٢'],[9,'٠٠:٠٩'],[59,'٠٠:٥٩'],[60,'٠١:٠٠'],[64,'٠١:٠٤'],
    [635,'١٠:٣٥'],[3599,'٥٩:٥٩'],[3600,'٠١:٠٠:٠٠'],[3903,'٠١:٠٥:٠٣']];
  for(const [seconds,value] of examples) {
    assert.equal(report.duration(seconds*1000),value);
    assert.match(report.metrics(report.timing(0,seconds*1000),'timing'),new RegExp('dir="ltr">'+value+'<'));
  }
  for(const value of [undefined,null,-1,NaN,Infinity]) assert.equal(report.duration(value),'غير متاح');
  assert.equal(report.duration(0),'٠٠:٠٠');
  assert.equal(report.elapsed(1000,65000),64000);
  assert.equal(report.elapsed(70000,65000),null);
});

test('completion time uses the Bahrain offset with no visible time zone label',()=>{
  const utc=Date.UTC(2026,11,3,13,54);
  assert.equal(report.date(utc),'٣ ديسمبر ٢٠٢٦');
  assert.equal(report.time(utc),'٤:٥٤ م');
  assert.doesNotMatch(report.metrics(report.timing(utc,64000)),/البحرين/);
  assert.equal(report.time(undefined),'غير متاح');
});

test('score rings keep the localized text outside SVG and use the exact fill',()=>{
  const expected=['٠٪','١٪','٥٪','١٠٪','٢٥٪','٥٠٪','٦٠٪','٧٥٪','٨٠٪','٩٩٪','١٠٠٪'];
  [0,1,5,10,25,50,60,75,80,99,100].forEach((value,index)=>{
    const markup=report.ring(value);
    assert.match(markup,new RegExp('</svg>.*dir="ltr">'+expected[index]+'<'));
    if(value>0) assert.match(markup,new RegExp('stroke-dasharray="'+value+' '+(100-value)+'"'));
    else assert.doesNotMatch(markup,/stroke-dasharray/);
  });
  for(const score of [0,59.9,60,79.9,80,100]) assert.equal(report.performance(score),'info');
  assert.equal(report.percent(null),'—');
});

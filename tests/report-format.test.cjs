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
  assert.equal(report.performance(59.9),'wrong');
  assert.equal(report.performance(60),'partial');
  assert.equal(report.performance(80),'correct');
  assert.equal(report.percent(null),'—');
});

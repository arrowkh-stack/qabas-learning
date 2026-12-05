const test=require('node:test');
const assert=require('node:assert/strict');

test('every lab report has a documented curriculum concept and preserves the selected readings',async()=>{
  const {catalog}=await import('../labs/catalog.mjs');
  const {controls}=await import('../labs/models.mjs');
  const {reportModel}=await import('../labs/report-model.mjs');
  const scopes=new Set();
  for(const lab of catalog){
    scopes.add(lab.path+'-'+lab.term);
    const spec=controls[lab.id];
    const first=spec.map(input=>input[4]);
    const alternatives=spec.flatMap(([,min,max,step],index)=>[min,max].map(value=>({
      values:first.map((saved,i)=>i===index?value:saved)
    })));
    const report=reportModel(lab.id,{readings:[{values:first},...alternatives],conclusion:'  نتيجة كتبتها بنفسي  '});
    assert.equal(report.samples[0].values.join(','),first.join(','),lab.id);
    assert.ok(report.principle.trim()&&report.lab.lesson&&report.lab.chapter,lab.id);
    assert.ok(report.rows.length>=2,lab.id);
    assert.equal(report.rows.length,report.samples.length,lab.id);
    assert.ok(report.rows.every(row=>row.length===report.heads.length&&row.every(cell=>
      typeof cell==='string'&&cell.trim()&&!/undefined|NaN|Infinity/.test(cell))),lab.id);
    assert.equal(report.conclusion,'نتيجة كتبتها بنفسي');
    const blank=reportModel(lab.id,{readings:[{values:['bad']}],conclusion:'   '});
    assert.equal(blank.rows.length,0,lab.id);
    assert.equal(blank.figure,null,lab.id);
    assert.equal(blank.conclusion,'',lab.id);
  }
  assert.equal(scopes.size,8);
});

test('shows only model conditions, controlled readings and recorded ruler measurements',async()=>{
  const {reportModel}=await import('../labs/report-model.mjs');
  const plant=reportModel('plant-light',{readings:[{values:[0,1]},{values:[1,1]}]});
  assert.deepEqual(plant.rows.map(row=>row.slice(1)),[['غائب','متاح','متاح','غير متاحة'],['متاح','متاح','متاح','متاحة']]);
  assert.equal(plant.figure.kind,'plant');
  const water=reportModel('water',{readings:[{values:[0,40]},{values:[0,210]},{values:[20]}]});
  assert.equal(water.rows.length,3);
  assert.deepEqual(water.rows.map(row=>row.at(-1)),['ثلج وماء','ثلج وماء','سائل']);
  const mixed=reportModel('solution',{readings:[{values:[4,200]},{values:[5,300]}]});
  assert.equal(mixed.figure,null);
  const controlled=reportModel('solution',{readings:[{values:[4,200]},{values:[4,400]},{values:[5,200]}]});
  assert.deepEqual(controlled.figure.points,[[200,20],[400,10]]);
  const wave=reportModel('wave',{readings:[{values:[2],marks:[1,8.5]},{values:[3]}]});
  assert.equal(wave.rows[0].at(-1),'٧٫٥');
  assert.equal(wave.rows[1].at(-1),'—');
  assert.equal(reportModel('soil-infiltration',{readings:[{values:[0,1]}]}).rows[0].at(-1),'٢٩٪');
});

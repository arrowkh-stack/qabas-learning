const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const sandbox = {URL, document:{currentScript:{src:'https://example.test/qabas-learning/qabas-icons.js'},addEventListener(){}}};
vm.runInNewContext(read('qabas-roles.js'),sandbox);
vm.runInNewContext(read('qabas-icons.js'),sandbox);
const icons = sandbox.QabasIcons;
const atlas = 'icons/qabas-icon-family.webp';

test('every registered tool resolves to local decorative artwork with a real asset', () => {
  const worker = read('service-worker.js');
  assert(worker.includes('./'+atlas));
  assert(read('qabas-icons.css').includes('./'+atlas));
  assert.equal(fs.readFileSync(path.join(root,atlas)).toString('ascii',8,12),'WEBP');
  for (const role of ['student','parent','teacher']) {
    for (const tool of sandbox.QabasRoles.catalog) {
      const markup = icons.html(icons.forRoute(tool.route,role) || tool.icon);
      assert.match(markup,/aria-hidden="true"/,tool.route);
      assert.match(markup,/qabas-raster/,tool.route);
      const coordinates = markup.match(/--q-art-x:([\d.]+)%;--q-art-y:([\d.]+)%/);
      assert(coordinates,tool.route);
      assert(coordinates.slice(1).every(value=>Number(value)>=0 && Number(value)<=100),tool.route);
    }
  }
});
test('assigns four distinct illustrations to the grade and subject combinations', () => {
  const subjects={timss4math:'math',timss4science:'lab',timss8math:'progress',timss8science:'science'};
  const cells=Object.entries(subjects).map(([path,art])=>{
    assert.equal(icons.subject(path),art);
    assert.equal(icons.forRoute('#'+path+'~details'),art);
    const markup=icons.html(art);
    assert.match(markup,/qabas-raster/);
    return markup.match(/--q-art-x:[^"]+/)[0];
  });
  assert.equal(new Set(cells).size,4);
});

test('uses a shared decorative tile for role artwork and secondary cards', () => {
  for (const name of ['student','parent','teacher','family','teacher-guide','simulation','paper','diagnostic','report']) {
    assert.match(icons.tile(name),/qabas-icon-tile qabas-icon-small/);
    assert.match(icons.tile(name),new RegExp('data-qabas-art="'+name+'"'));
  }
});
test('distinguishes family follow-up, learner progress and daily challenges', () => {
  assert.equal(icons.forRoute('progress','parent'),'family-progress');
  assert.equal(icons.forRoute('progress','student'),'progress');
  assert.equal(icons.forRoute('qb-daily-timss4math','student'),'daily');
  assert.notEqual(icons.forRoute('progress-transfer','parent'),icons.forRoute('progress','parent'));
});
test('converts lesson pictographs and preserves meaningful math symbols', () => {
  assert.match(icons.lesson('🔬','science'),/data-qabas-art="science"/);
  for (const notation of ['x²','÷','✓','∈','◉','١٠ⁿ']) assert.equal(icons.lesson(notation,'math'),notation);
});


const audited=require('../docs/curriculum-icon-audit.json');
const registry=require('../qabas-curriculum-icons.js');
vm.runInNewContext(read('qabas-curriculum-art.js'),sandbox);
vm.runInNewContext(read('qabas-curriculum-icons.js'),sandbox);

test('separates mathematical illustrations that represent different objects or plots',()=>{
  const cases={
    '7-1':'circle-measure','7-5':'solid-collection','7-6':'prism-cylinder','7-7':'pyramid-cone',
    '7-8':'prism-net','7-9':'pyramid-net','7-10':'sphere-measure',
    '9-2':'function-map','9-8':'scatter-data','10-2':'histogram','10-3':'pie-chart',
    '10-6':'box-plot','10-7':'stem-and-leaf','2-8':'powers','2-9':'scientific-notation',
  };
  for(const [id,icon] of Object.entries(cases)) assert.equal(registry.lesson('timss8math',id),icon);
  const grade4={
    '2-4':'column-add','2-5':'column-subtract','3-4':'dot-data','3-5':'statistics','3-6':'double-bars',
    '4-4':'function-table','5-2':'decimal-shift','7-1':'division-remainder','8-4':'angles','8-6':'quadrilateral',
    '9-5':'transformations','11-1':'fraction-strip','12-1':'hundred-grid-decimal',
  };
  for(const [id,icon] of Object.entries(grade4)) assert.equal(registry.lesson('timss4math',id),icon);
  const sphere=icons.html('sphere-measure'),net=icons.html('pyramid-net');
  assert.match(sphere,/<ellipse [^>]*rx="24"/);
  assert.doesNotMatch(net,/<ellipse|<circle/);
  assert.match(net,/M31 31L40 13L49 31Z/);
  assert.match(icons.html('histogram'),/x="17".*x="32".*x="47"/);
  assert.match(icons.html('stem-and-leaf'),/٢ ٥ ٧/);
});

test('matches science models to the actual experiments and rejects mismatched identities',()=>{
  const trials=[
    ['timss4science','4-1','earth-rotation','day-night'],
    ['timss4science','8-1','surface-friction','friction'],
    ['timss4science','8-2','work-energy','work-energy'],
    ['timss4science','10-1','soil-infiltration','soil-water'],
    ['timss4science','10-2','fossil-imprint','fossil'],
    ['timss8science','1-1','solution','solution'],
    ['timss8science','1-2','ph-scale','acid-base'],
    ['timss8science','2-2','defense-barriers','immunity'],
    ['timss8science','3-2','lung-volume','lungs'],
    ['timss8science','4-1','lunar-phases','lunar-cycle'],
    ['timss8science','4-2','light-years','star-light'],
    ['timss8science','8-1','endocrine-signal','endocrine'],
    ['timss8science','9-2','runoff-path','runoff-pollution'],
    ['timss8science','10-1','uniform-motion','uniform-motion'],
    ['timss8science','10-2','constant-acceleration','acceleration'],
  ];
  for(const [course,lesson,id,icon] of trials){
    assert.equal(registry.experiment(course,lesson,id),icon);
    assert.equal(registry.experiment(course,lesson,'different-experiment'),'');
    assert.match(icons.html(icon),/aria-hidden="true"/,icon);
  }
  assert.equal(registry.skill('timss8science',{key:'skill:تحديد مواقع العناصر في الجدول الدوري'}),'periodic-table');
  assert.equal(registry.skill('timss8science',{key:'skill:توقع أثر تغير هرم الطاقة'}),'energy-pyramid');
  assert.notEqual(registry.lesson('timss8science','3-2'),registry.experiment('timss8science','3-2','lung-volume'));
});

test('keeps the audit, field catalog and public icon records in agreement',async()=>{
  const {catalog}=await import('../labs/catalog.mjs');
  const coverage=require('../docs/labs/coverage.json');
  const labs=require('../docs/labs/lab-registry.json');
  const iconRecords=new Map(audited.lessons.map(row=>[row.experimentId,row]));
  assert.equal(iconRecords.size,222);
  assert.equal(catalog.length,222);
  assert.equal(audited.chapters.length,43);
  assert.equal(audited.skills.length,305);
  for(const lab of catalog){
    const row=iconRecords.get(lab.id);
    assert.deepEqual([row.path,row.lesson,row.experimentTitle],[lab.path,lab.lesson,lab.title]);
    assert.equal(registry.lesson(lab.path,lab.lesson),row.icon.lesson);
    assert.equal(registry.experiment(lab.path,lab.lesson,lab.id),row.icon.experiment);
    assert(row.previous.lesson && row.previous.experiment && row.reason.lesson && row.reason.experiment);
    assert(icons.html(row.icon.lesson) && icons.html(row.icon.experiment),lab.id);
    assert.equal(coverage.find(item=>item.lab===lab.id).iconReview.approved,row.icon.experiment);
    assert.equal(labs.find(item=>item.id===lab.id).iconReview.approved,row.icon.experiment);
  }
  for (const skill of audited.skills){
    assert.equal(registry.skill(skill.path,{key:skill.id,chapterId:skill.chapter}),skill.icon,skill.id);
    assert(icons.html(skill.icon),skill.id);
  }
});

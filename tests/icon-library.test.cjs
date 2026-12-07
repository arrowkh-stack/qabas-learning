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

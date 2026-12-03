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
const sprite = read('icons/platform.svg');

test('every registered tool resolves to local decorative artwork with a real asset', () => {
  const worker = read('service-worker.js');
  assert(worker.includes('./icons/platform.svg'));
  for (const tool of sandbox.QabasRoles.catalog) {
    const artwork = icons.html(icons.forRoute(tool.route,'student') || tool.icon);
    assert.match(artwork,/aria-hidden="true"/,tool.route);
    const asset = artwork.match(/https:\/\/example\.test\/qabas-learning\/(icons\/[^"#]+)(?:#([^"]+))?/);
    assert(asset,tool.route);
    assert(fs.existsSync(path.join(root,asset[1])),asset[1]);
    assert(worker.includes('./'+asset[1]),asset[1]);
    if (asset[2]) assert(sprite.includes('<symbol id="'+asset[2]+'"'),asset[2]);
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

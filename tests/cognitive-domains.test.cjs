const assert = require('node:assert/strict');
const test = require('node:test');
require('../assessment-official-sources.js');

const domains = Object.freeze({
  knowing: 'المعرفة',
  applying: 'التطبيق',
  reasoning: 'الاستدلال'
});
const paths = ['timss4math','timss4science','timss8math','timss8science'];
test('each imported assessment item has an explicit and consistent TIMSS cognitive domain', () => {
  const sources = globalThis.qabasLocalAssessmentSources;
  const ids = new Set();
  assert.deepEqual(Object.keys(sources).sort(), [...paths].sort());
  for (const path of paths) {
    assert.ok(sources[path].length > 0, path);
    for (const item of sources[path]) {
      assert.ok(item.id, path);
      assert.ok(!ids.has(item.id), 'duplicate question id: ' + item.id);
      ids.add(item.id);
      assert.ok(Object.hasOwn(domains,item.cognitiveDomain), 'missing or invalid cognitive domain: ' + item.id);
      assert.equal(item.cognitive, domains[item.cognitiveDomain], 'inconsistent cognitive domain: ' + item.id);
      if (item.activity) {
        assert.equal(item.cognitiveDomain, Object.keys(domains)[item.activity.cognitive], 'inconsistent activity classification: ' + item.id);
      }
    }
  }
});

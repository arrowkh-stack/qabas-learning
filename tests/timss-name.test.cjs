const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');

const source=fs.readFileSync(require.resolve('../qabas-text.js'),'utf8');
const {name,numberText,publishedText}=vm.runInNewContext(
  source+'\n({name:QabasStudyName,numberText:qabasNumberText,publishedText:qabasPublishedText});'
);

test('preserves the official edition and localizes neighboring numbers',()=>{
  for(const value of ['TIMSS 2027','TIMSS ٢٠٢٧','timss ۲۰۲۷','\u2066TIMSS\u00a02027\u2069','TIMSS\u200f\n ٢٠۲7']) {
    assert.equal(numberText('دراسة '+value+' | 14 من 20'),'دراسة TIMSS 2027 | ١٤ من ٢٠');
    assert.equal(publishedText('دراسة '+value+' | 14٪'),'دراسة TIMSS 2027 | ١٤٪');
    assert.equal(name.isolated(value),'\u2066TIMSS\u00a02027\u2069');
  }
  assert.equal(publishedText('TIMSS 2019 | 2027'),'TIMSS 2019 | ٢٠٢٧');
  assert.equal(publishedText('TIMSS 20270'),'TIMSS ٢٠٢٧٠');
});

test('renders the name as one isolated unit in markup and preserves it in shortened text',()=>{
  const html=name.html('رحلة TIMSS ٢٠٢٧ | ٦',part=>part);
  assert.match(html,/<bdi data-qabas-study-name lang="en" dir="ltr" style="white-space:nowrap">TIMSS 2027<\/bdi>/);
  assert.equal(name.nonbreaking('النسخة TIMSS ۲۰۲۷'),'النسخة TIMSS\u00a02027');
  assert.equal(name.clip('قبل TIMSS ٢٠٢٧ بعد',9),'قبل…');
  assert.equal(name.clip('قبل TIMSS ٢٠٢٧ بعد',14),'قبل TIMSS 2027…');
  assert.equal(name.clip('TIMSS ٢٠٢٧.pdf',25,''),'TIMSS 2027.pdf');
});

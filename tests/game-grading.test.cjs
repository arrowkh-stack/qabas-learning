const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');

const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const grader=vm.runInNewContext(read('qabas-text.js')+'\nQabasNumericAnswer;');
const alphabets=['0123456789','٠١٢٣٤٥٦٧٨٩','۰۱۲۳۴۵۶۷۸۹'];
const format=(value,alphabet)=>value.replace(/[0-9٠-٩۰-۹]/g,digit=>
  alphabet[alphabets.map(encoding=>encoding.indexOf(digit)).find(index=>index!==-1)]);
const controls=/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const audits=[
  {
    game:'number-treasures',hash:'667b2c1839976229a7e7fe0dd3395ed8cb593c091e0b94ee864f7fd79b0f8399',
    numeric:[
      [170,50],[1000,8465,4656,3424,29],[4,24,15,17,45],
      [4,17,36,36],[600,280,69,282,32,1536,2430,60],[2800,1800,276,884,80,16,40]
    ],visuals:14
  },{
    game:'bahrain-knowledge-drive',hash:'9f98a993f14f9f829054d68dd078c861a8c5d7537852e845a96c55f6d76d8470',
    numeric:[
      [400000,382510,50,170],[3424,4656,8465,1000,26,29],[8,18,45,17,15],
      [36,36,17,4],[60,2430,1536,32,282,69,280,600],[884,276,1800,2800,4,9,206,312,8,26]
    ],visuals:16
  }
];

for (const {game,hash,numeric,visuals} of audits) {
  const source=read('games/'+game+'.html');
  const line=source.match(/^const stages=(.+);$/m)?.[0];
  assert.ok(line,'missing bank declaration in '+game);
  const stages=JSON.parse(line.slice('const stages='.length,-1));
  test(game+' retains the audited bank, alternatives, explanations, diagrams and tables',()=>{
    assert.equal(createHash('sha256').update(line).digest('hex'),hash);
    assert.equal(stages.length,6);
    const questions=stages.flatMap(stage=>stage.qs);
    assert.equal(questions.length,60);
    assert.equal(new Set(questions.map(q=>q.itemId)).size,60);
    assert.equal(questions.filter(q=>q.v).length,visuals);
    for (const stage of stages) assert.equal(stage.qs.length,10);
    for (const q of questions) {
      assert.ok(q.t?.trim()&&q.a?.trim()&&q.e?.trim(),q.itemId);
      if(q.v) assert.match(q.v.html,/<(?:svg|table)\b|class="math4-column/);
    }
  });
  test(game+' accepts all audited numeric answers with three digit systems and rejects wrong values',()=>{
    stages.forEach((stage,index)=>{
      const questions=stage.qs.filter(q=>!q.opts);
      assert.equal(questions.length,numeric[index].length);
      questions.forEach((q,i)=>{
        const expected=String(numeric[index][i]);
        assert.equal(format(q.a.replace(controls,''),alphabets[0]),expected,q.itemId);
        for (const alphabet of alphabets) {
          const answer=format(expected,alphabet);
          assert.equal(grader.gradeGame(q,answer),true,q.itemId);
          assert.equal(grader.gradeGame(q,'\u202b\u2066'+answer+'\u2069\u202c'),true,q.itemId);
          assert.equal(grader.gradeGame(q,format(String(Number(expected)+1),alphabet)),false,q.itemId);
          assert.equal(grader.gradeGame(q,answer+' كجم'),null,q.itemId);
        }
      });
    });
  });
  test(game+' grades the original option token in every position and rejects every distractor',()=>{
    for (const q of stages.flatMap(stage=>stage.qs).filter(q=>q.opts)) {
      const values=[q.a,...q.opts];
      assert.equal(new Set(values.map(value=>format(value.replace(controls,''),alphabets[0]))).size,values.length,q.itemId);
      for (let offset=0;offset<values.length;offset++) {
        const options=values.slice(offset).concat(values.slice(0,offset));
        options.forEach((value,index)=>assert.equal(grader.gradeGame(q,value),index===(values.length-offset)%values.length,q.itemId));
      }
    }
  });
}
test('validates numeric syntax and compares exact decimal values without rounding',()=>{
  for (const [input,expected] of [
    ['\u061c\u200f\u202a\u2066۲٤٬٠٠٠\u2069\u202c','24000'],['1,234,567','1234567'],
    ['١،٢٣٤','1234'],['۱\u202f۲۳۴','1234'],['−۰۰۱٫۵۰۰','-1.5'],['.50','0.5'],
    ['+000.000','0'],['-0','0'],['9007199254740993','9007199254740993']
  ]) assert.equal(grader.decimal(input),expected,input);
  for (const input of [
    '', ' ', '\u2066\u2069', '1,23', '1,234٬567', '12 34', '3\u200b5', '3\t5','3\n5',
    '5,5','1.2.3','2.','3+5','٨/٢','1e3','0xFF','NaN','Infinity','5 كجم','--1','4-',null,{},'1'.repeat(151)
  ]) assert.equal(grader.decimal(input),null,JSON.stringify(input));
  assert.equal(grader.gradeGame({a:'9007199254740993'},'9007199254740992'),false);
  assert.equal(grader.gradeGame({a:'invalid'},'invalid'),null);
});

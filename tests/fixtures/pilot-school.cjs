// Uses synthetic student records and verified, disjoint questions from the local bank.
async function seedTeacher(page){
  return page.evaluate(()=>{
    const course='timss4math';
    const candidates=qbCatalog(course).map(q=>qbImportedQuestion(course,q.id)).filter(q=>
      q?.max===1&&q.skillKey&&q.term===1&&q.content&&q.cognition&&q.difficulty&&q.type);
    const forms=Map.groupBy(candidates,q=>JSON.stringify([q.skillKey,q.content,q.cognition,q.difficulty,q.type]));
    const parts=[], used=new Set();
    for(const items of forms.values()){
      const aliases=new Set(used), distinct=items.filter(q=>{
        if(q.aliases.some(alias=>aliases.has(alias)))return false;
        q.aliases.forEach(alias=>aliases.add(alias));
        return true;
  });
      if(distinct.length<3)continue;
      const group=distinct.slice(0,3);
      parts.push(group);
      group.flatMap(q=>q.aliases).forEach(alias=>used.add(alias));
      if(parts.length===3)break;
    }
    if(parts.length<3)throw Error('No three equivalent disjoint forms in the test bank');
    const students=[{id:'pupil',name:'طالب اختبار اصطناعي'},{id:'other',name:'طالب آخر تجريبي'}];
    const archives=['خط أساس','بعد التدخل','متابعة'].map((phase,index)=>({
      phase,date:Date.UTC(2026,8,15+7*index,5),measurement:{path:course,ids:parts.map(group=>group[index].id)},
      skills:['أ','ب','ج'],
      students:students.map(row=>({...row,values:index?['correct','correct','correct']:['wrong','wrong','correct']}))
    }));
    qbWrite('classes',[{id:'test-v7',name:'رابع ٢',students,archives,current:null}]);
    qbTeacherDraw();
    return [...new Set(parts.map(group=>group[0].skillKey))];
  });
}
module.exports={seedTeacher};

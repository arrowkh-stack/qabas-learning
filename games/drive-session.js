(() => {
  const maxSpeed=100/.42;
  const bounded=(value,min,max,fallback=min)=>Number.isFinite(value)&&value>=min&&value<=max?value:fallback;
  const whole=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
  const answerValue=value=>typeof value==='string'?value.slice(0,300):typeof value==='number'&&Number.isFinite(value)?String(value):'';
  function restore(raw,stages,scope) {
    if(!raw||typeof raw!=='object'||(raw.schema!==undefined&&raw.schema!==2)||
       (raw.scope!==undefined&&raw.scope!==scope)||!Array.isArray(raw.selection)||
       !raw.selection.length||new Set(raw.selection).size!==raw.selection.length||
       !raw.selection.every(j=>whole(j,0,stages.length-1))||
       !Array.isArray(raw.queue)||!raw.queue.length||raw.queue.length>800||
       !whole(raw.i,0,raw.queue.length-1)||!whole(raw.started,1,8640000000000000)) return null;
    const question=ref=>{
      const {j,k}=ref||{}, item=whole(j,0,stages.length-1)&&whole(k,0,800)?stages[j].qs[k]:null;
      if(!item||!raw.selection.includes(j)||ref.itemId&&item.itemId&&ref.itemId!==item.itemId) return null;
      const opts=item.opts?[item.a,...item.opts]:null;
      const order=ref.choiceOrder;
      return {...item,j,k,hintsUsed:whole(ref.hintsUsed,0,3)?ref.hintsUsed:0,
        ...(opts&&Array.isArray(order)&&order.length===opts.length&&new Set(order).size===opts.length&&
          order.every(o=>opts.includes(o))?{choiceOrder:order.slice()}: {})};
    };
    const questionList=items=>Array.isArray(items)&&items.length<=800?items.map(question):[];
    const logs=items=>Array.isArray(items)&&items.length<=5000?items.map(row=>{
      const q=question(row?.q);
      return q&&typeof row.ok==='boolean'?{q,value:answerValue(row.value),ok:row.ok,hints:whole(row.hints,0,3)?row.hints:0}:null;
    }):[];
    const phase=raw.schema===2?raw.phase:(raw.pendingQuestion||raw.remedial?'question':'drive');
    const locked=phase==='feedback',remedial=raw.remedial===true;
    if(!['drive','question','feedback'].includes(phase)||(remedial&&phase==='drive')||
       !whole(raw.energy,locked||remedial?0:1,3)) return null;
    const queue=questionList(raw.queue),baseQueue=remedial?questionList(raw.baseQueue):queue.slice();
    const log=logs(raw.log),attempts=logs(raw.attempts??raw.log),first=logs(raw.first);
    if(queue.includes(null)||!baseQueue.length||baseQueue.includes(null)||
       [log,attempts,first].some(rows=>rows.includes(null))||log.length!==raw.i+Number(locked)||
       log.some((entry,i)=>entry.q.j!==queue[i]?.j||entry.q.k!==queue[i]?.k)||
       (raw.schema===2&&(!Array.isArray(raw.log)||attempts.length<log.length))) return null;
    const objects=Array.isArray(raw.objects)&&raw.objects.length<=5000?raw.objects.filter(o=>
      o&&Number.isFinite(o.z)&&o.z>=0&&o.z<=1000000&&Number.isFinite(o.x)&&Math.abs(o.x)<=1&&
      ['gem','car','cone'].includes(o.type)&&typeof o.taken==='boolean').map(({x,z,type,taken})=>({x,z,type,taken})):[];
    const stageIndex=whole(raw.stageIndex,0,stages.length-1)?raw.stageIndex:queue[raw.i].j;
    return {schema:2,scope,phase,selection:raw.selection.slice(),queue,baseQueue,log,attempts,first,i:raw.i,
      remedial,fallQuestion:phase!=='drive'&&raw.fallQuestion===true,energy:raw.energy,started:raw.started,
      playedMs:bounded(raw.playedMs,0,Number.MAX_SAFE_INTEGER,0),stageIndex,objects,
      inv:bounded(raw.inv,0,10,1.5),finish:bounded(raw.finish,1,1000000,1),
      lane:bounded(raw.lane,-.88,.88,0),speed:bounded(raw.speed,0,maxSpeed,0),
      distance:bounded(raw.distance,0,1000000,0),hits:bounded(raw.hits,0,1000000,0),
      totalCrystals:bounded(raw.totalCrystals,0,1000000,0),
      batchCollected:bounded(raw.batchCollected,0,1000000,0),
      input:phase==='question'?answerValue(raw.input):'',
      choice:phase==='question'&&queue[raw.i].opts?.concat(queue[raw.i].a).includes(raw.choice)?raw.choice:'',
      mode:raw.mode==='test'?'test':'learn'};
  }
  globalThis.QabasDriveSession=Object.freeze({restore,maxSpeed});
})();

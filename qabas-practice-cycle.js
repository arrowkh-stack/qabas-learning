/* Rotate through unique displayed exercises within a single training scope. */
(() => {
  const exhausted='لقد استعرضت جميع التمارين المتاحة لهذه المهارة';

  function unique(items,keyOf) {
    const byContent=new Map(), ids=new Set();
    for (const item of items) {
      const key=keyOf(item);
      if (ids.has(item.id) || byContent.has(key)) continue;
      ids.add(item.id);
      byContent.set(key,item);
    }
    return byContent;
  }

  function create(keyOf,shuffle) {
    let order=[], previousOrder=[], seen=new Set(), last;

    function remember(item) {
      const key=keyOf(item);
      if (!seen.has(key)) previousOrder.push(key);
      seen.add(key);
      last=key;
    }

    function next(items) {
      const available=unique(items,keyOf);
      if (!available.size || (available.size===1 && available.has(last))) return null;
      const pending=order.filter(key=>available.has(key) && !seen.has(key));
      const queued=new Set(pending);
      const missing=[...available.keys()].filter(key=>!seen.has(key) && !queued.has(key));
      order=[...pending,...shuffle(missing)];
      if (!order.length) {
        seen=new Set();
        order=shuffle([...available.keys()]);
        if (order[0]===last && order.length>1) [order[0],order[1]]=[order[1],order[0]];
        if (order.length>2 && order.every((key,i)=>key===previousOrder[i])) {
          [order[1],order[2]]=[order[2],order[1]];
        }
        previousOrder=[];
      }
      const key=order.shift();
      const item=available.get(key);
      remember(item);
      return item;
    }

    return {next,remember};
  }

  const api=Object.freeze({create,exhausted});
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  globalThis.QabasPracticeCycle=api;
})();

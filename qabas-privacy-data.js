(() => {
  const dataStorage=globalThis.QabasRoles?.storage || localStorage;
  const attempts='qabas-learning-attempts-v1';
  const rollback=new Set(['qabas-transfer-journal-v1','qabas-transfer-undo-v1']);
  const personal=new Set([attempts,'qabas-pdf-student-v1','qabas-next-v1-evidence','qabas-next-v1-reviews','qabas-next-v1-lab-log','qabas-next-v1-lab-history',
    'qabas-next-v1-lesson-resume','qabas-next-v1-last-subject','qabas-next-v1-science8-last-forms']);
  const personalKeys=/^(?:qabas-next-v1-(?:draft-|diagnostic-queue-|math8-form-|learn-master:)|qabas-learning-last-form-v1-|qabas-science-timss[48]science-[12]-(?:drive|treasures):|pearls-v1:|bahrain-drive-v1:|qabas-transfer-(?:game-v1-|game-used-v1-|active-profile-))/;
  const resetKey='qabas-privacy-reset-v1';
  const matches=(key,scope)=>rollback.has(key)||key===attempts||
    (scope==='all'&&(personal.has(key)||personalKeys.test(key)));
  function revision(storage=dataStorage) {
    const raw=storage.getItem(resetKey);
    let stored;
    try { stored=JSON.parse(raw)||{}; } catch { stored={}; }
    return {all:Number(stored.all)||0,attempts:Number(stored.attempts)||0};
  }
  let known;
  try { known=revision(); } catch { known={all:0,attempts:0}; }
  const handlers=new Set();
  const exclusive=task=>{
    const version=globalThis.QabasRoles?.version;
    const run=()=>{
      if(version!==globalThis.QabasRoles?.version) throw new Error('role changed');
      return task();
    };
    return navigator.locks?.request?navigator.locks.request('qabas-progress-transfer',run):Promise.resolve().then(run);
  };
  globalThis.QabasRoles?.onChange(()=>{
    try { known=revision(); } catch { known={all:0,attempts:0}; }
  });
  function notify(current) {
    const scope=current.all!==known.all?'all':current.attempts!==known.attempts?'attempts':'';
    known=current;
    if(scope) for(const handler of handlers) handler(scope);
  }
  addEventListener('storage',event=>{
    if(event.key===(dataStorage.eventKey?.(resetKey) ?? resetKey)&&event.storageArea===localStorage)
      return exclusive(()=>notify(revision())).catch(()=>{});
  });
  function canWrite(key) {
    if(!matches(key,'all')) return true;
    const now=revision();
    return known.all===now.all&&(!matches(key,'attempts')||known.attempts===now.attempts);
  }
  const stamp=storage=>JSON.stringify(revision(storage));
  function clear(scope) {
    if(!['attempts','all'].includes(scope)) return Promise.reject(new Error('scope'));
    const erase=()=>{
      const keys=Array.from({length:dataStorage.length},(_,index)=>dataStorage.key(index))
        .filter(key=>key!==null&&matches(key,scope));
      const current=revision();
      const marker={...current,[scope]:current[scope]+1};
      dataStorage.setItem(resetKey,JSON.stringify(marker));
      // Clear recovery copies first so that a later open cannot restore removed answers.
      try {
        for(const key of [...keys.filter(key=>rollback.has(key)),...keys.filter(key=>!rollback.has(key))])
          dataStorage.removeItem(key);
        if(keys.some(key=>dataStorage.getItem(key)!==null)) throw new Error('storage');
      } finally { known=marker; }
      return keys.length;
    };
    return exclusive(erase);
  }
  globalThis.QabasPrivacyData=Object.freeze({canWrite,clear,stamp,onReset:handler=>handlers.add(handler)});
})();

(() => {
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const termLabel=value=>'الفصل الدراسي '+(value===1?'الأول':'الثاني');

  function card({title,icon,art,href,attributes='',className='',meta='',indicator='',done=false}) {
    const tag=href?'a':'button';
    return '<'+tag+' class="q-lab-card'+(className?' '+className:'')+'" '+(href?'href="'+escape(href)+'"':'type="button"')+' '+attributes+'>'+
      (art||QabasIcons.tile(icon))+'<strong>'+escape(title)+'</strong>'+
      (meta?'<small class="q-lab-card-meta">'+meta+'</small>':'')+
      (indicator==='expand'?'<span class="qabas-card-chevron" aria-hidden="true"></span>':'')+
      (done?'<span class="q-lab-completed">أُنجز</span>':'')+'</'+tag+'>';
  }

  function terms(values,selected,{href,control}={}) {
    const tag=href?'nav':'div';
    return '<'+tag+' class="q-lab-terms" '+(href?'':'role="group" ')+'aria-label="الفصل الدراسي">'+
      values.map(value=>card({
        title:termLabel(value),
        icon:'library',href:href?.(value),
        attributes:href?(value===selected?'aria-current="page"':''):
          control+'="'+value+'" aria-pressed="'+(value===selected)+'"'
      })).join('')+'</'+tag+'>';
  }

  function search({label,placeholder=label,attribute='',value='',maxlength,visibleLabel=false}) {
    const input='<input type="search" autocomplete="off" placeholder="'+escape(placeholder)+'"'+
      (attribute?' '+attribute:'')+(maxlength?' maxlength="'+maxlength+'"':'')+' value="'+escape(value)+'">';
    const icon=QabasIcons.tile('diagnostic');
    if(visibleLabel) return '<label class="qabas-search-field">'+escape(label)+
      '<span class="q-lab-search">'+icon+input+'</span></label>';
    return '<label class="q-lab-search">'+icon+'<span class="q-lab-visually-hidden">'+escape(label)+'</span>'+input+'</label>';
  }

  globalThis.QabasCurriculumDirectory=Object.freeze({card,terms,search,termLabel});
})();

(() => {
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

  function card({title,icon,art,href,attributes='',meta='',done=false}) {
    const tag=href?'a':'button';
    return '<'+tag+' class="q-lab-card" '+(href?'href="'+escape(href)+'"':'type="button"')+' '+attributes+'>'+
      (art||QabasIcons.tile(icon))+'<strong>'+escape(title)+'</strong>'+
      (meta?'<small class="q-lab-card-meta">'+meta+'</small>':'')+
      (done?'<span class="q-lab-completed">أُنجز</span>':'')+'</'+tag+'>';
  }

  function terms(values,selected,{href,control}={}) {
    const tag=href?'nav':'div';
    return '<'+tag+' class="q-lab-terms" '+(href?'':'role="group" ')+'aria-label="الفصل الدراسي">'+
      values.map(value=>card({
        title:'الفصل الدراسي '+(value===1?'الأول':'الثاني'),
        icon:'library',href:href?.(value),
        attributes:href?(value===selected?'aria-current="page"':''):
          control+'="'+value+'" aria-pressed="'+(value===selected)+'"'
      })).join('')+'</'+tag+'>';
  }

  function search({label,placeholder=label,attribute='',value='',maxlength}) {
    return '<label class="q-lab-search">'+QabasIcons.tile('diagnostic')+
      '<span class="q-lab-visually-hidden">'+escape(label)+'</span>'+
      '<input type="search" autocomplete="off" placeholder="'+escape(placeholder)+'"'+
      (attribute?' '+attribute:'')+(maxlength?' maxlength="'+maxlength+'"':'')+' value="'+escape(value)+'"></label>';
  }

  globalThis.QabasCurriculumDirectory=Object.freeze({card,terms,search});
})();

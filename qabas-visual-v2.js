/* Qabas visual v2: no storage, grading or navigation changes. */
(() => {
 const path='./assets/visual-v2/mascot/';
 const heroes={
  student:['مرحبًا بك في قَبَس','نواصل رحلة التعلّم والتميّز','تعلّم • اكتشف • تدرّب • تطوّر','welcome'],
  teacher:['مرحبًا بك في مسار المعلم','معًا نصنع التميّز','أدوات للتعليم والتقويم ومتابعة التقدّم','organise'],
  parent:['مرحبًا بك في مسار ولي الأمر','بشراكتك يزدهر مستقبل ابنك','تابع رحلة التعلّم وقدّم الدعم المناسب','family']
 };
 function image(name,cls){const i=document.createElement('img');i.className=cls;i.src=path+name+'.webp';i.alt='';i.width=384;i.height=384;i.decoding='async';i.loading='lazy';i.setAttribute('aria-hidden','true');i.addEventListener('error',()=>i.remove(),{once:true});return i}
 function home(nav,role){if(!nav)return;const a=heroes[role]||heroes.student;let hero=document.getElementById('qv2-role-hero');if(!hero){hero=document.createElement('section');hero.id='qv2-role-hero';hero.className='qv2-hero qb-no-print';nav.before(hero)}const copy=document.createElement('div');const k=document.createElement('strong');k.textContent=a[0];const h=document.createElement('h3');h.textContent=a[1];const p=document.createElement('p');p.textContent=a[2];copy.append(k,h,p);hero.replaceChildren(copy,image(a[3],'qv2-hero-art'))}
 function heading(detail,title,id,role){const head=detail?.querySelector('.detail-head');if(!head)return;let art='';const t=String(title||'');
 if(/تعلّم وأتقن|تعلم وأتقن|رفيق (المتعلم|التعلّم|التعلم|المتعلّم)/.test(t))art='explain';
 else if(/مختبرات/.test(t))art='experiment';
 else if(/الألعاب التعليمية|مغامرات قَبَس/.test(t))art='game';
 else if(/خريطة أدائي|رحلة تقدّمي|رحلة تقدّم ابني/.test(t))art=role==='parent'?'family':'analyse';
 else if(id==='qb-teacher'||id==='teachers'||/رفيق المعلم|صفوفي/.test(t))art='organise';
 else if(id==='guide')art='family';
 else if(id==='timss4')art='welcome';
 else if(id==='timss8')art='read';
 else if(/لوحة التعلّم|لوحة تعلّم ابني/.test(t))art=role==='teacher'?'organise':role==='parent'?'family':'read';
 if(!art)return;head.classList.add('qv2-context');head.append(image(art,'qv2-context-art'))}
 globalThis.QabasVisualV2=Object.freeze({home,heading});
})();
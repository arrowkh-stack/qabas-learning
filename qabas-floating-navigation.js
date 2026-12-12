(() => {
  const actions=[
    {id:'homeLink', label:'الصفحة الرئيسية', icon:'<path d="m3 10 9-7 9 7M5.5 8.2V21h13V8.2M10 21v-6h4v6"/>'},
    {id:'qabasSearchTrigger', label:'البحث في المنصة', icon:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>'}
  ];
  const homeTab=['qabas-guide','الرئيسية','home',/^qabas-guide$/];
  const tabs={
    student:[
      ['learning-hub~learn','تعلّم وأتقن','lessons',/^(?:learning-hub~learn|qb-(?:lessons|desk|study)-)/,'qb-lessons'],
      ['games','الألعاب','games',/^(?:games|fourth-math-games|qb-games-|science-games-|star-play|play)/],
      ['progress','تقدّمي','progress',/^(?:progress(?:$|~)|mastery$|qb-(?:map|review)-)/]
    ],
    teacher:[
      ['teachers','رفيق المعلم','classes',/^teachers(?:$|~)/],
      ['learning-hub~assessment-tools','التقويم','assessment',/^(?:learning-hub~assessment-tools|qb-(?:diagnostic|teacher-worksheet|teacher-exam|full)-?|simulation-|worksheet-|grade[48]-(?:math|science)-bank[^~]*~.*\bintent=(?:simulation|worksheet)\b)/],
      ['qb-teacher~class','التقارير','reports',/^qb-teacher~(?:class|student|report)/]
    ],
    parent:[
      ['progress','رحلة ابني','progress',/^(?:progress(?:$|~(?!reports(?:$|&)))|qb-parent-)/],
      ['guide','دعم ابني','family',/^(?:guide|family-mastery|training|paper-assessment|daily)(?:$|~)/],
      ['progress~reports','التقارير','reports',/^progress~reports(?:$|&)/]
    ]
  };
  const artBase=new URL('./assets/visual-v2/icons/',document.currentScript.src);
  const artKeys=new Set(['lessons','games','progress','classes','assessment','reports','family']);
  const gameDirectory=/^(?:qb-games-timss[48](?:math|science)|science-games-timss[48]science-s[12]|fourth-math-games)$/;
  const icon=key=>artKeys.has(key)
    ? '<img width="26" height="26" alt="" src="'+new URL(key+'.webp',artBase)+'">'
    : QabasIcons.action(key)||QabasIcons.html(key);
  const control=(label,key)=> {
    const button=document.createElement('button');
    button.type='button';
    button.innerHTML='<span class="qabas-mobile-icon" aria-hidden="true">'+icon(key)+'</span>';
    const title=document.createElement('span');
    title.textContent=label;
    button.append(title);
    return button;
  };
  const mobile=matchMedia('(max-width: 780px), (pointer: coarse) and (max-height: 500px) and (max-width: 950px)');
  const sheetKey='qabasMobileMore';

  class FloatingNavigation extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      this.setAttribute('role','navigation');
      this.setAttribute('aria-label','التنقل السريع');
      const home=this.getAttribute('home-href');
      actions.forEach(({id,label,icon},index)=>{
        const control=document.createElement(home?'a':'button');
        control.className='qabas-float-action';
        control.setAttribute('aria-label',label);
        if (home) control.href=home+(index?'#search':'#qabas-guide');
        else {
          control.id=id;
          control.type='button';
          if(index) {
            control.setAttribute('aria-haspopup','dialog');
            control.setAttribute('aria-controls','qabasSearchDialog');
          }
        }
        control.innerHTML='<span class="qabas-float-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" '+
          'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icon+
          '</svg></span><span class="qabas-float-label" aria-hidden="true">'+label+'</span>';
        control.addEventListener('pointerenter',event=>{
          control.toggleAttribute('data-mouse-over',event.pointerType==='mouse');
        });
        control.addEventListener('pointerleave',()=>control.removeAttribute('data-mouse-over'));
        this.append(control);
      });
      if ((!home || document.documentElement.dataset.qabasStandalone==='game') && globalThis.QabasRoles) {
        if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>this.setupMobile(),{once:true});
        else this.setupMobile();
      }
    }

    setupMobile() {
      this.routeButtons=new Map();
      this.bar=document.createElement('div');
      this.bar.className='qabas-mobile-tabs';
      this.append(this.bar);
      this.sheet=document.createElement('dialog');
      this.sheet.className='qabas-mobile-more';
      this.sheet.id='qabasMobileMore';
      this.sheet.setAttribute('aria-labelledby','qabasMobileMoreTitle');
      this.append(this.sheet);
      this.sheet.addEventListener('cancel',event=>{event.preventDefault();this.dismiss();});
      this.sheet.addEventListener('click',event=>{if(event.target===this.sheet)this.dismiss();});
      addEventListener('popstate',()=>{
        if (history.state?.[sheetKey]) {
          this.showMore(false);
          return;
        }
        if (!this.sheet.open && !this.waitingForBack) return;
        if (this.sheet.open) this.sheet.close();
        this.more?.setAttribute('aria-expanded','false');
        const next=this.afterMore;
        this.afterMore=null;
        this.waitingForBack=false;
        if(next) queueMicrotask(next);
        else this.more?.focus({preventScroll:true});
      });
      addEventListener('hashchange',()=>this.syncMobile());
      document.addEventListener('qabas-role-changed',()=>this.syncMobile());
      document.addEventListener('fullscreenchange',()=>{
        document.body.toggleAttribute('data-qabas-mobile-fullscreen',Boolean(document.fullscreenElement));
      });
      mobile.addEventListener('change',()=>{
        if (!mobile.matches && this.sheet.open) this.dismiss();
      });
      this.syncMobile();
      if (history.state?.[sheetKey]) this.showMore(false);
    }

    syncMobile() {
      if (!this.bar) return;
      const role=QabasRoles.initial;
      const route=location.hash.slice(1);
      const enabled=role && tabs[role] && !document.body.hasAttribute('data-qabas-welcome');
      this.toggleAttribute('data-mobile-ready',Boolean(enabled));
      if (!enabled) {
        if(this.sheet.open) this.dismiss();
        return;
      }
      if (this.currentRole!==role) this.renderTabs(role);
      if (role==='student' && gameDirectory.test(route)) this.gameDirectory=route;
      let active=null;
      for(const [tab,button] of this.routeButtons) {
        if(tab[3].test(route)) active=button;
        button.removeAttribute('aria-current');
      }
      if (this.hasAttribute('home-href') && role==='student') active=this.routeButtons.get(tabs.student[1]);
      (active||this.more).setAttribute('aria-current','page');
      if (this.sheet.open && this.sheetUrl!==location.href) this.dismiss();
    }

    renderTabs(role) {
      this.currentRole=role;
      this.bar.replaceChildren();
      this.routeButtons.clear();
      for(const tab of [homeTab,...tabs[role]]) {
        const [route,label,key,,subjectRoute]=tab;
        const button=control(label,key);
        button.addEventListener('click',()=>{
          const subject=globalThis.qbRead?.('last-subject','');
          let target=route;
          if (subjectRoute && /^timss[48](?:math|science)$/.test(subject)) target=subjectRoute+'-'+subject;
          if (route==='games' && this.gameDirectory) target=this.gameDirectory;
          if (!this.hasAttribute('home-href') && location.hash!=='#'+target) QabasNavigation.preserveOnReplace(target);
          this.navigate(target);
        });
        this.routeButtons.set(tab,button);
        this.bar.append(button);
      }
      this.more=control('المزيد','more');
      this.more.setAttribute('aria-haspopup','dialog');
      this.more.setAttribute('aria-controls',this.sheet.id);
      this.more.setAttribute('aria-expanded','false');
      this.more.addEventListener('click',()=>this.showMore());
      this.bar.append(this.more);
    }

    navigate(route) {
      const home=this.getAttribute('home-href');
      if(home) location.assign(home+'#'+route);
      else if(location.hash!=='#'+route) goPage(route);
    }

    showMore(push=true) {
      if (!mobile.matches || !this.hasAttribute('data-mobile-ready') || this.sheet.open || this.waitingForBack) return;
      if (push) {
        globalThis.QabasNavigation?.save();
        history.pushState({...history.state,[sheetKey]:true},'',location.href);
      }
      this.sheetUrl=location.href;
      const panel=document.createElement('div');
      panel.className='qabas-mobile-more-panel';
      const heading=document.createElement('header');
      heading.innerHTML='<h2 id="qabasMobileMoreTitle">المزيد</h2>';
      const close=control('إغلاق','close');
      close.className='qabas-mobile-more-close';
      close.setAttribute('aria-label','إغلاق');
      close.addEventListener('click',()=>this.dismiss());
      heading.append(close);
      const grid=document.createElement('div');
      grid.className='qabas-mobile-more-grid';
      const add=(label,key,action)=>{
        const button=control(label,key);
        button.addEventListener('click',()=>this.dismiss(action));
        grid.append(button);
      };
      const used=new Set([homeTab[0],...tabs[this.currentRole].map(tab=>tab[0])]);
      for(const [route,label,,key] of (QabasRoles.destinations()||[]).flat()) {
        if (used.has(route) || !QabasRoles.allowed(route) || ['qb-settings','story'].includes(route)) continue;
        used.add(route);
        add(label,key,()=>this.navigate(route));
      }
      add('إعدادات القراءة','settings',()=>this.navigate('qb-settings'));
      add('البحث في المنصة','search',()=>{
        const search=document.getElementById('qabasSearchTrigger');
        if(search?.tagName==='BUTTON') search.click();
        else this.navigate('search');
      });
      add('مساعدة قَبَس','teacher-guide',()=>this.navigate('school-help'));
      add('عن قَبَس','vision',()=>this.navigate('story'));
      add('تغيير المسار','switch',()=>{
        if (this.hasAttribute('home-href')) this.navigate('qabas-roles');
        else QabasRoleUI.choose();
      });
      const appearance=document.createElement('div');
      appearance.className='qabas-mobile-more-themes';
      appearance.setAttribute('role','group');
      appearance.setAttribute('aria-label','المظهر');
      for(const [mode,label] of [['light','نهاري'],['dark','ليلي'],['system','تلقائي']]) {
        const option=document.querySelector('.qabas-theme-control [data-mode="'+mode+'"]');
        if (!option) continue;
        const button=control(label,'system');
        button.dataset.mobileTheme=mode;
        const svg=option.querySelector('svg');
        if (svg) button.firstElementChild.replaceChildren(svg.cloneNode(true));
        button.addEventListener('click',()=>{
          option.click();
          this.syncTheme();
        });
        appearance.append(button);
      }
      panel.append(heading,appearance,grid);
      this.sheet.replaceChildren(panel);
      this.syncTheme();
      this.sheet.showModal();
      this.more.setAttribute('aria-expanded','true');
      close.focus({preventScroll:true});
    }

    syncTheme() {
      for(const button of this.sheet.querySelectorAll('[data-mobile-theme]')) {
        button.setAttribute('aria-pressed',String(document.documentElement.dataset.themeMode===button.dataset.mobileTheme));
      }
    }

    dismiss(next) {
      if (!this.sheet.open) return;
      this.sheet.close();
      this.more.setAttribute('aria-expanded','false');
      if (history.state?.[sheetKey] && this.sheetUrl===location.href) {
        this.afterMore=next;
        this.waitingForBack=true;
        history.back();
      } else next?.();
    }
  }

  customElements.define('qabas-floating-navigation',FloatingNavigation);
})();

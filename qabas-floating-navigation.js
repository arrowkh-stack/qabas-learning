(() => {
  const actions=[
    {id:'homeLink', label:'الصفحة الرئيسية', icon:'<path d="m3 10 9-7 9 7M5.5 8.2V21h13V8.2M10 21v-6h4v6"/>'},
    {id:'qabasSearchTrigger', label:'البحث في المنصة', icon:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>'}
  ];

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
    }
  }

  customElements.define('qabas-floating-navigation',FloatingNavigation);
})();

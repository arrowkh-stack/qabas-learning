(() => {
  const actions=[
    {id:'homeLink',label:'الصفحة الرئيسية',icon:'home'},
    {id:'qabasSearchTrigger',label:'البحث في المنصة',icon:'search'}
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
        if (home) control.href=index?home+'#search':home;
        else {
          control.id=id;
          control.type='button';
          if(index) {
            control.setAttribute('aria-haspopup','dialog');
            control.setAttribute('aria-controls','qabasSearchDialog');
          }
        }
        control.innerHTML='<span class="qabas-float-icon" aria-hidden="true">'+QabasIcons.html(icon)+
          '</span><span class="qabas-float-label" aria-hidden="true">'+label+'</span>';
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

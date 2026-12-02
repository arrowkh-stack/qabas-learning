(() => {
  const institution='المعهد الديني الجعفري';
  const author='أ. خليل إبراهيم إسماعيل';
  const label='إعداد:';
  const credit=institution+' | '+label+' '+author;
  const font='"IBM Plex Sans Arabic", Tahoma, sans-serif';
  const markup=()=>'<span class="qabas-credit" dir="rtl"><strong>'+institution+'</strong> '+
    '<span class="qabas-credit-divider" aria-hidden="true">|</span> '+
    '<span>'+label+' <strong>'+author+'</strong></span></span>';

  function draw(context,{right,top,size=18,ink='#526671',gold='#C99C48'}) {
    context.save();
    context.direction='rtl';
    context.textAlign='right';
    context.textBaseline='top';
    const part=(text,weight)=>{
      context.font=weight+' '+size+'px '+font;
      context.fillStyle=ink;
      context.fillText(text,right,top);
      right-=context.measureText(text).width;
    };
    part(institution,700);
    right-=size*.55;
    context.fillStyle=gold;
    context.fillRect(right,top+size*.18,1,size*.72);
    right-=size*.55;
    part(label+' ',400);
    part(author,700);
    context.restore();
  }

  function connect() {
    const pageFooter=document.querySelector('body > .qabas-site-footer');
    if (pageFooter) {
      pageFooter.insertAdjacentHTML('afterbegin',markup());
      document.body.classList.add('qabas-footer-layout');
    }
    for (const element of document.querySelectorAll('[data-qabas-author]')) element.textContent=author;
    for (const element of document.querySelectorAll('[data-qabas-preparation]')) element.textContent=label+' '+author;
  }

  const printCredit=document.createElement('style');
  // CSS margin boxes need a literal, including on browsers that do not inherit custom properties into them.
  printCredit.textContent=['qabas-flow','qabas-wide'].map(page=>
    '@page '+page+' { @bottom-right { content: '+JSON.stringify(credit)+'; direction: rtl; text-align: right; } }'
  ).join('\n');
  document.head.append(printCredit);
  const printFallback=()=>printCredit.sheet?.cssRules[0]?.cssRules?.length?''
    : '<footer class="qprint-credit-fallback">'+markup()+'</footer>';
  document.addEventListener('DOMContentLoaded',connect,{once:true});
  globalThis.QabasFooter=Object.freeze({credit,markup,draw,printFallback});
})();

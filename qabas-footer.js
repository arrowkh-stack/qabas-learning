(() => {
  const institution='المعهد الديني الجعفري';
  const author='أ. خليل إبراهيم إسماعيل';
  const label='إعداد:';
  const credit=institution+' | '+label+' '+author;
  const font='"IBM Plex Sans Arabic", Tahoma, sans-serif';
  const markup=()=>'<span class="qabas-credit" dir="rtl"><strong>'+institution+'</strong> '+
    '<span class="qabas-credit-divider" aria-hidden="true">|</span> '+
    '<span>'+label+' <strong>'+author+'</strong></span></span>';

  function draw(context,{right,top,size=18,ink='#153D50',gold='#C99C48'}) {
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

  function drawPage(context,{width,height,margin,index,count,note='',ink='#153D50',gold='#C99C48'}) {
    const size=18, top=height-margin+2;
    context.save();
    const measure=(text,weight)=>{
      context.font=weight+' '+size+'px '+font;
      return context.measureText(text).width;
    };
    const creditWidth=measure(institution,700)+measure(label+' ',400)+measure(author,700)+size*1.1;
    context.fillStyle=gold;
    context.fillRect(margin,top-11,width-2*margin,2);
    draw(context,{right:(width+creditWidth)/2,top,size,ink,gold});
    context.font='400 '+size+'px '+font;
    context.textBaseline='top'; context.direction='rtl'; context.textAlign='left'; context.fillStyle=ink;
    const digits=value=>String(value).replace(/[0-9]/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]);
    context.fillText('صفحة '+digits(index+1)+' من '+digits(count),margin,top);
    if(note){
      context.font='400 15px '+font;
      context.textAlign='center';
      context.fillText(note,width/2,top+26,width-2*margin);
    }
    context.restore();
  }
  function nativeRules(page) {
    return '@page '+page+' { @bottom-center { content: '+JSON.stringify(institution+'   '+label+' '+author)+'; direction: rtl; } }';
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
  printCredit.textContent=['qabas-flow','qabas-wide','qabas-report'].map(nativeRules).join('\n');
  document.head.append(printCredit);
  const printFallback=()=>printCredit.sheet?.cssRules[0]?.cssRules?.length?''
    : '<footer class="qprint-credit-fallback">'+markup()+'</footer>';
  document.addEventListener('DOMContentLoaded',connect,{once:true});
  globalThis.QabasFooter=Object.freeze({credit,markup,draw,drawPage,nativeRules,printFallback});
})();

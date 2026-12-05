import {organismScene,plantScene} from './living-lab.mjs';
import {prismDiagram} from './prism.mjs';

const put=(x,y,text)=>`<text x="${x}" y="${y}" text-anchor="middle">${text}</text>`;
const line=(x1,y1,x2,y2,cls='axis')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
const box=(x,y,w,h,cls)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`;
const dot=(x,y,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" class="filled"/>`;
const directDot=(x,y,attributes)=>`<g ${attributes}><circle cx="${x}" cy="${y}" r="13" class="q-direct-hit"/>${dot(x,y,5)}</g>`;
const svg=body=>`<svg viewBox="0 0 320 190" class="q-lab-visual q-lab-expansion-svg" aria-hidden="true">${body}</svg>`;
const seq=n=>Array.from({length:n},(_,i)=>i);
const motionGraph=(r,n)=>{
  const {maxX,maxY,minY,points,xUnit,yUnit,cursor}=r;
  const x=i=>42+246*i/maxX,y=i=>142-106*(i-minY)/(maxY-minY);
  const tick=r.minY<0?[minY,0,maxY]:[0,maxY/2,maxY];
  return svg(line(x(0),y(0),x(maxX),y(0))+line(x(0),y(minY),x(0),y(maxY))+
    tick.map(v=>line(x(0),y(v),x(maxX),y(v),'q-lab-guide')+put(22,y(v)+4,n(v))).join('')+
    seq(maxX+1).slice(1).map(v=>line(x(v),y(0)-3,x(v),y(0)+3)+put(x(v),156,n(v))).join('')+
    `<polyline class="trace" points="${points.map(([a,b])=>`${x(a)},${y(b)}`).join(' ')}"/>`+
    (r.second?`<polyline class="q-lab-second-line" points="${r.second.map(([a,b])=>`${x(a)},${y(b)}`).join(' ')}"/>`:'')+
    line(x(cursor[0]),y(0),x(cursor[0]),y(cursor[1]),'measure')+
    line(x(0),y(cursor[1]),x(cursor[0]),y(cursor[1]),'measure')+`<g data-math-drag="1">${dot(x(cursor[0]),y(cursor[1]),8)}</g>`+
    put(162,178,xUnit)+put(74,21,yUnit));
};
const grid=(width,height,cw)=>{
  const x=160-width*cw/2,y=88-height*cw/2;
  return seq(width*height).map(i=>box(x+(i%width)*cw,y+Math.floor(i/width)*cw,cw,cw,'q-lab-unit')).join('');
};
const builders={
  graph:motionGraph,
  'shop-steps4':(r,n)=>{
    const stage=[`سعران ${n(r.a)} و${n(r.b)}`,'اجمع لتجد ثمن القطعتين',
      `${n(r.a)} + ${n(r.b)} = ${n(r.total)}`,`${n(r.total)} − ${n(r.b)} = ${n(r.a)}`];
    return svg(['أفهم','أخطط','أحسب','أتحقّق'].map((label,i)=>
      box(22+70*i,35,67,41,i===r.phase?'q-lab-added':'q-lab-unit')+put(55+70*i,61,label)).join('')+
      box(38,94,244,61,'q-lab-unit')+put(161,129,stage[r.phase]));
  },
  'savings-plan':(r,n)=>{
    const cell=26,left=103,first=51;
    const row=(label,top,value)=>put(55,top+17,label)+seq(8).map(i=>{
      const x=left+i*cell;
      return box(x,top,cell-2,26,i+1===r.days?'q-lab-added':'q-lab-unit')+put(x+13,top+17,n(value(i+1)));
    }).join('');
    return svg(row('اليوم',first,i=>i)+row('الرصيد',first+28,i=>i*r.daily)+
      put(172,143,`الهدف ${n(r.goal)} دينارًا · ${r.amount>=r.goal?'بلغت الهدف':'تواصل الادّخار'}`));
  },
  'daily-table':(r,n)=>svg(['اليوم','المجموع'].map((label,i)=>put(98+125*i,33,label)).join('')+
    r.rows.map((row,j)=>row.map((value,i)=>box(36+125*i,47+40*j,123,37,j===2?'q-lab-added':'q-lab-unit')+
      put(98+125*i,71+40*j,n(value))).join('')).join('')),
  'parts-tape':(r,n)=>{
    const portion=218*r.known/r.whole;
    return svg(line(50,61,269,61,'measure')+put(159,48,`المجموع ${n(r.whole)}`)+
      box(50,81,portion,44,'q-lab-unit')+box(50+portion,81,218-portion,44,'q-lab-added')+
      put(50+portion/2,109,n(r.known))+put(50+(218+portion)/2,109,n(r.left))+
      put(162,165,`المتبقّي ${n(r.whole)} − ${n(r.known)}`));
  },
  'product-bounds':(r,n)=>{
    const biggest=Math.max(r.high,r.guess)*1.1,x=v=>43+234*v/biggest;
    return svg(line(x(0),106,x(biggest),106)+line(x(r.low),106,x(r.high),106,'trace')+
      dot(x(r.guess),106,5)+line(x(r.guess),61,x(r.guess),97,'measure')+
      put(x(r.guess),53,n(r.guess))+put(160,157,`التقدير بين ${n(r.low)} و${n(r.high)}`));
  },
  'grouping-choice':(r,n)=>{
    const equation=`${n(r.rows)} × ${n(r.cols)} = ${n(r.total)}`;
    return svg((r.math?box(43,49,234,65,'q-lab-unit')+put(160,86,equation):
      seq(r.rows).map(i=>seq(r.cols).map(j=>box(160-r.cols*21/2+j*21,20+i*17,18,14,'q-lab-unit')).join('')).join(''))+
      put(161,171,r.math?'الصفوف مجموعات متساوية':equation));
  },
  'guess-check4':(r,n)=>svg(seq(4).map(i=>{
    const x=49+i*59, expensive=i<r.guess;
    return box(x,42,54,51,expensive?'q-lab-added':'q-lab-unit')+put(x+27,76,n(expensive?5:3));
  }).join('')+put(159,133,`المجموع ${n(r.total)} · المطلوب ${n(r.target)}`)+
    put(160,172,r.total===r.target?'التخمين صحيح':'غيّر عدد الهدايا من كل نوع')),
  'transport-plan':(r,n)=>svg(seq(r.vehicles).map(i=>{
    const x=25+(i%7)*39,y=34+Math.floor(i/7)*43;
    return box(x,y,36,29,'q-lab-unit')+put(x+18,y+20,n(i<r.quotient?r.seats:r.remainder));
  }).join('')+put(161,165,`عدد المركبات المطلوبة ${n(r.vehicles)}`)),
  'shape-pattern-plan':(r,n)=>{
    const colors=['#dfba49','#5688bb','#479366','#bc5d56'];
    const start=Math.floor((r.index-1)/4)*4;
    return svg(colors.map((color,i)=>`<rect width="48" height="48" x="${38+i*64}" y="61" rx="5"
      fill="${color}" stroke="currentColor" stroke-width="${start+i+1===r.index?3:1}"/>`+put(62+i*64,134,n(start+i+1))).join('')+
      put(161,172,`الدورة المختارة · ${r.color}`));
  },
  'ordered-list-plan':(r,n)=>svg(r.pairs.map(([a,b],i)=>{
    const x=18+(i%5)*58,y=30+Math.floor(i/5)*39;
    return box(x,y,53,34,'q-lab-added')+put(x+26,y+22,`${n(a)}، ${n(b)}`);
  }).join('')+put(160,173,`عدد الأزواج ${n(r.pairs.length)}`)),
  'measurement-logic':(r,n)=>svg(r.names.map((name,i)=>{
    const y=45+42*i;
    return put(41,y+12,name)+box(65,y,r.lengths[i]*0.48,22,r.result.includes(name)?'q-lab-added':'q-lab-unit')+
      put(272,y+15,n(r.lengths[i]));
  }).join('')+put(155,176,'تُقارن الأطوال بالسنتيمتر')),
  'fraction-share':(r,n)=>{
    if(r.division) return svg(box(42,54,237,61,'q-lab-added')+
      put(160,91,`${n(r.whole)} ÷ ${n(r.parts)} = ${n(r.result)}`));
    const cell=247/r.parts,w=r.whole/r.parts;
    return svg(seq(r.parts).map(i=>{
      const x=35+i*cell;
      return box(x,40,cell-3,100,i<r.chosen?'q-lab-added':'q-lab-unit')+
        seq(w).map(j=>dot(x+cell/2+((j%2)*2-1)*6,50+12*Math.floor(j/2),2.25)).join('');
    }).join('')+put(161,171,`عناصر الجزء المطلوب ${n(r.result)}`));
  },
  'decimal-model-plan':(r,n)=>{
    const scale=12,left=45;
    return svg(seq(r.a+r.b).map(i=>box(left+scale*i,72,scale-1,39,i<r.a?'q-lab-unit':'q-lab-added')).join('')+
     line(left+15*scale,52,left+15*scale,127,'measure')+put(left+15*scale,148,'١٫٥ لتر')+
     put(158,34,`المجموع ${n(r.sum)} لتر`));
  },
  'square-count-plan':(r,n)=>{
    const u=16,left=160-r.n*u/2;
    const gridCells=seq(r.n**2).map(i=>box(left+i%r.n*u,22+Math.floor(i/r.n)*u,u,u,'q-lab-unit')).join('');
    return svg(gridCells+`<rect x="${left}" y="22" width="${r.k*u}" height="${r.k*u}" class="q-lab-perimeter" fill="none"/>`+put(160,157,`مواضع مربعات هذا الحجم ${n(r.small)}`)+
      put(159,179,`جميع الأحجام ${n(r.all)}`));
  },
  'guess-check8':(r,n)=>svg(box(44,36,232,50,'q-lab-unit')+put(161,66,`٤ × ${n(r.guess)} + ٥ = ${n(r.total)}`)+
    box(44,102,232,43,'q-lab-added')+put(161,129,`الهدف ${n(r.target)} · الفرق ${n(r.total-r.target)}`)),
  'polyomino-model':(r,n)=>svg(r.shapes.map((shape,i)=>{
    const x=27+71*(i%4),y=22+46*Math.floor(i/4),u=8;
    return shape.map(([a,b])=>box(x+u*a,y+u*b,u,u,'q-lab-unit')).join('');
  }).join('')+put(161,174,`${n(r.shapes.length)} أشكال متميزة`)),
  'frequency-plan8':(r,n)=>svg(r.bins.map((count,i)=>{
    const y=34+i*33,low=10+5*i;
    return box(47,y-18,225,29,i===Math.floor((r.value-10)/5)?'q-lab-added':'q-lab-unit')+
      put(119,y+1,`${n(low)} إلى أقل من ${n(low+5)}`)+put(248,y+1,n(count));
  }).join('')+put(158,172,'التكرارات مرتبة حسب الفئة')),
  'probability-plan':(r,n)=>svg(r.outcomes.map((row,i)=>{
    const x=33+66*(i%4),y=26+35*Math.floor(i/4);
    const matches=row.filter(Boolean).length===r.success;
    return box(x,y,58,29,matches?'q-lab-added':'q-lab-empty')+
      row.map((success,j)=>`<circle cx="${x+11+12*j}" cy="${y+15}" r="3.5" class="${success?'q-lab-base':'q-lab-empty'}"/>`).join('');
  }).join('')+put(159,177,`حالات تحقق المطلوب ${n(r.count)}`)),
  'four-step-cost':(r,n)=>{
    const lessons=[`المسافة ${n(r.km)} كم. قارن تسعير أ وب.`,'قارن الرسم الثابت وسعر الكيلومتر قبل الجمع.',
      `كلفة أ ${n(r.first)} · كلفة ب ${n(r.second)}`,r.first===r.second?'الخياران متساويان في الكلفة':
      `الخيار ${r.first<r.second?'أ':'ب'} أقل بمقدار ${n(Math.abs(r.first-r.second))}`];
    return svg(['أفهم','أخطط','أحسب','أتحقق'].map((label,i)=>
      box(24+i*69,42,67,40,i===r.phase?'q-lab-added':'q-lab-unit')+put(58+69*i,67,label)).join('')+
      put(160,126,lessons[r.phase]));
  },
  'set-tiles':(r,n)=>svg(r.universe.map((value,i)=>{
    const x=30+(i%6)*44,y=44+Math.floor(i/6)*49;
    return box(x,y,41,44,r.selected.includes(value)?'q-lab-added':'q-lab-empty')+put(x+21,y+26,n(value))+
      (r.candidate?.includes(value)?dot(x+21,y+35,3):'');
  }).join('')+put(160,164,r.candidate?'النقطة تميّز عنصر المجموعة المرشحة':'الخانات الملوّنة تحقق الشرط')),
  'venn-plan':(r,n)=>svg('<circle cx="120" cy="86" r="54" class="q-lab-unit" fill-opacity=".65"/><circle cx="199" cy="86" r="54" class="q-lab-base" fill-opacity=".47"/>'+
    put(92,29,'النشاط أ')+put(226,29,'النشاط ب')+put(102,92,n(r.left))+put(160,92,n(r.both))+
    put(218,92,n(r.right))+put(160,169,`خارج النشاطين ${n(r.neither)}`)),
  'odd-pattern':(r,n)=>{
    const u=16,x=160-r.size*u/2,y=25;
    return svg(seq(r.size**2).map(i=>{
      const col=i%r.size,row=Math.floor(i/r.size);
      return box(x+col*u,y+row*u,u-1,u-1,row===r.size-1||col===r.size-1?'q-lab-added':'q-lab-unit');
    }).join('')+put(160,171,`أُضيفت ${n(r.last)} وحدات · المربّع ${n(r.sum)} وحدة`));
  },
  'reverse-plan':(r,n)=>svg([r.output,r.mid,r.start].map((v,i)=>
    box(51+76*i,78,65,44,i===2?'q-lab-added':'q-lab-unit')+put(83+76*i,105,n(v))).join('')+
    put(118,54,`اطرح ${n(r.added)}`)+put(198,54,'اقسم على ٢')+
    put(160,170,'نرجع من المخرج إلى المدخل')),
  'relation-differences':(r,n)=>svg(r.values.map((v,i)=>{
    const x=43+63*i;
    return box(x,44,55,38,'q-lab-unit')+put(x+27,69,n(i+1))+
      box(x,89,55,38,'q-lab-added')+put(x+27,114,n(v));
  }).join('')+put(161,158,`الفروق ${r.diffs.map(n).join('، ')}`)),
  'seating-plan':(r,n)=>{
    const left=160-r.cols*22/2;
    return svg(seq(r.rows).map(i=>seq(r.cols).map(j=>
      box(left+j*22,20+i*19,18,15,j<r.cols-r.aisle?'q-lab-unit':'q-lab-guide')).join('')).join('')+
      put(159,173,`المقاعد فقط ${n(r.count)} · مواضع الممر فارغة`));
  },
  'mental-percent':(r,n)=>svg(box(38,41,246,39,'q-lab-unit')+
    box(38,41,246*(r.quarter?0.25:0.15),39,'q-lab-added')+put(160,109,r.quarter?'ربع الكل':'١٠٪ + ٥٪')+
    put(160,159,`${r.parts.map(n).join(' + ')} = ${n(r.result)}`)),
  'estimate-percent':(r,n)=>svg(box(49,32,225,47,'q-lab-unit')+put(161,59,`${n(r.percentage)}٪ من ${n(r.whole)}`)+
    put(161,112,'نستبدل بقيم سهلة للحساب')+box(49,125,225,43,'q-lab-added')+
    put(161,151,`${n(r.roundedPercent)}٪ من ${n(r.roundedWhole)} = ${n(r.rounded)}`)),
  'reasonable-percent':(r,n)=>{
    const scale=Math.max(r.max,r.answer)*1.13,x=t=>42+237*t/scale;
    return svg(line(x(0),95,x(scale),95)+line(x(r.min),95,x(r.max),95,'trace')+
      [r.min,r.max].map(v=>line(x(v),88,x(v),103)+put(x(v),123,n(v))).join('')+
      dot(x(r.answer),95,5)+line(x(r.answer),59,x(r.answer),87,'measure')+
      put(x(r.answer),45,n(r.answer))+put(160,161,'الخط الملوّن يحدد المجال التقريبي'));
  },
  'logic-plan-grade8':r=>{
    const triangles=['72,25 107,85.62 37,85.62','144,86 144,33 197,86','222,86 222,44 294.75,86'];
    return svg(triangles.map((points,i)=>`<polygon class="${i===r.index?'q-lab-added':'q-lab-empty'}" points="${points}"/>`).join('')+
      put(159,135,r.result));
  },
  'triangle-construction':(r,n)=>{
    const u=Math.min(23,101/r.height),width=r.base*u,x=160-width/2,y=141,tx=x+r.offset*u,ty=y-r.height*u;
    return svg(line(x,y,x+width,y,'trace')+
      (r.phase>0?line(x,y,tx,ty,'measure'):'')+
      (r.phase===2?line(x+width,y,tx,ty,'trace')+dot(tx,ty,4):'')+
      put(x+11,y+19,`${n(r.left)}°`)+put(x+width-11,y+19,`${n(r.right)}°`)+
      put(160,37,`القاعدة ${n(r.base)} سم`));
  },
  'sentence-groups':(r,n)=>{
    const count=(amount,x)=>seq(amount).map(i=>dot(x+22*(i%4),54+24*Math.floor(i/4),5)).join('');
    return svg(box(41,33,102,91,'q-lab-unit')+box(179,33,102,91,'q-lab-added')+
      count(r.a,56)+count(r.b,193)+put(160,82,'+')+
      put(160,166,`${n(r.a)} + ${n(r.b)} = ${n(r.total)}`));
  },
  'expression-label':(r,n)=>svg(box(54,57,210,62,'q-lab-unit')+
    put(161,92,`${n(r.a)} − ${n(r.b)}${r.sentence?' = '+n(r.total):''}`)+
    put(162,160,r.sentence?'جملة تظهر فيها المساواة':'تعبير عددي يصف العملية')),
  'translate-operation':(r,n)=>svg(box(48,26,224,41,'q-lab-unit')+put(161,53,`س ${r.symbol} ${n(r.b)}`)+
    put(162,93,`عند التعويض عن س بـ ${n(r.a)}`)+box(48,116,224,43,'q-lab-added')+
    put(161,144,`${n(r.a)} ${r.symbol} ${n(r.b)} = ${n(r.total)}`)),
  'estimate-product':(r,n)=>svg(box(52,37,216,45,'q-lab-unit')+
    put(160,66,`${n(r.a)} × ${n(r.b)} = ${n(r.total)}`)+put(159,108,'بعد التقريب')+
    box(52,126,216,42,'q-lab-added')+put(160,152,`${n(r.rounded[0])} × ${n(r.rounded[1])} = ${n(r.estimate)}`)),
  'products-by-place':(r,n)=>{
    const width=220/r.parts.length;
    return svg(put(160,34,`${n(r.whole)} × ${n(r.factor)}`)+r.parts.map((value,i)=>{
      const x=50+i*width;
      return box(x,47,width-1,37,'q-lab-unit')+box(x,86,width-1,39,'q-lab-added')+
        put(x+width/2,71,n(value))+put(x+width/2,112,n(r.products[i]));
    }).join('')+put(161,164,`مجموع نواتج المنازل ${n(r.total)}`));
  },
  'ten-product':(r,n)=>svg(box(50,27,220,43,'q-lab-unit')+put(161,53,`${n(r.whole)} × ${n(r.multiplier)} = ${n(r.base)}`)+
    put(161,94,'ثم تُضرب المجموعة في عشرة')+box(50,116,220,42,'q-lab-added')+put(161,143,`${n(r.base)} × ١٠ = ${n(r.total)}`)),
  'products-by-factor':(r,n)=>svg(r.parts.map((part,i)=>box(41,32+i*53,240,44,i?'q-lab-added':'q-lab-unit')+
    put(160,59+i*53,`${n(r.whole)} × ${n(part)} = ${n(r.products[i])}`)).join('')+
    put(160,169,`مجموع جزأَي الضرب ${n(r.total)}`)),
  'division-display':(r,n)=>{
    const header=['الجزء المقسوم','رقم الناتج','الباقي'];
    return svg(header.map((label,i)=>put(63+95*i,33,label)).join('')+
      r.steps.map((step,j)=>[step.partial,step.digit,step.remainder].map((v,i)=>
         box(19+95*i,48+36*j,93,33,i===1?'q-lab-added':'q-lab-unit')+
         put(64+95*i,70+36*j,n(v))).join('')).join('')+
      put(162,178,`الناتج ${n(r.quotient)} · الباقي ${n(r.remainder)}`));
  },
  'mixed-decimal-display':(r,n)=>{
    const grids=seq(r.whole+1).map(j=>seq(100).map(i=>box(27+j*69+(i%10)*6,55+Math.floor(i/10)*6,
      6,6,j<r.whole||i<r.hundredths?'q-lab-base':'q-lab-empty')).join('')).join('');
    return svg(grids+put(158,145,`${n(r.whole)} وحدة كاملة و${n(r.hundredths)} من مئة`)+put(159,174,n(r.decimal)));
  },
  'inequality-line':(r,n)=>{
    const x=i=>161+18*i,y=92,limit=x(r.limit);
    const edge=x(r.positive?6:-6),tip=r.positive?-7:7;
    return svg(line(x(-6),y,x(6),y)+seq(13).map(i=>line(x(i-6),y-4,x(i-6),y+4)+
      (i%2===0?put(x(i-6),116,n(i-6)):'')).join('')+
      line(limit,y,edge,y,'trace')+`<path d="M${edge+tip} ${y-6} l${-tip} 6 ${tip} 6" class="trace"/>`+
      `<g data-direct-axis="${r.a?1:0}:x:161:18"><circle cx="${limit}" cy="${y}" r="13" class="q-direct-hit"/>
        <circle cx="${limit}" cy="${y}" r="6" class="${r.closed?'filled':'q-lab-open-dot'}"/></g>`+
      (r.a?put(160,24,`${n(-r.a)} × س ${r.closed?'≤':'&lt;'} ${n(r.right)}`):'')+
      put(160,44,`س ${r.symbol==='<'?'&lt;':r.symbol} ${n(r.limit)}`)+
      put(157,162,r.closed?'الحد مشمول':'الحد غير مشمول'));
  },
  'function-map':(r,n)=>{
    const inputs=[...new Set(r.pairs.map(p=>p[0]))];
    const outputs=[...new Set(r.pairs.map(p=>p[1]))];
    const y=index=>63+45*index;
    return svg(r.pairs.map(([a,b])=>line(60,y(inputs.indexOf(a)),253,y(outputs.indexOf(b)),'measure')).join('')+
      inputs.map((a,i)=>dot(60,y(i))+put(40,y(i)+4,n(a))).join('')+
      outputs.map((b,i)=>dot(253,y(i))+put(275,y(i)+4,n(b))).join('')+
      put(55,28,'المدخلات')+put(252,28,'المخرجات')+
      put(160,179,r.valid?'مخرج واحد لكل مدخل':'مدخل له مخرجان'));
  },
  scatter:(r,n)=>{
    const x=v=>47+35*v,y=v=>145-14*v;
    return svg(line(x(0),y(0),x(7),y(0))+line(x(0),y(0),x(0),y(8))+
      seq(8).map(i=>line(x(0),y(i),x(7),y(i),'q-lab-guide')+put(28,y(i)+4,n(i))).join('')+
      seq(7).map(i=>put(x(i),161,n(i))).join('')+r.points.map(([a,b])=>dot(x(a),y(b),5)).join('')+
      put(158,181,r.trend));
  },
  monomial:(r,n)=>{
    const power=(variable,value)=>`${variable}<tspan baseline-shift="super" font-size="8">${n(value)}</tspan>`;
    const expression=r.mode==='product'?`${n(2)}${power('س',r.a)} × ${n(3)}${power('س',r.b)}`:
      r.mode==='quotient'?`${n(8)}${power('س',r.a)} ÷ ${n(2)}${power('س',r.b)}`:`(${n(2)}${power('س',r.a)})<tspan baseline-shift="super" font-size="8">${n(r.b)}</tspan>`;
    const op={product:'+ ',quotient:'− ',power:'× '}[r.mode];
    const result=r.exponent===0?'':power('س',r.exponent);
    return svg(box(45,25,230,43,'q-lab-unit')+put(161,51,expression)+
      put(161,99,`حساب الأس · ${n(r.a)} ${op}${n(r.b)}`)+
      box(45,118,230,43,'q-lab-added')+put(161,146,`${n(r.coefficient)}${result}`));
  },
  'compound-events':(r,n)=>{
    const cell=28,left=94,top=37;
    return svg(seq(4).map(i=>put(left-16,top+18+i*cell,n(i+1))+
      seq(4).map(j=>box(left+j*cell,top+i*cell,cell-1,cell-1,i<r.first&&j<r.second?'q-lab-added':'q-lab-unit')).join('')
    ).join('')+seq(4).map(j=>put(left+14+j*cell,top-7,n(j+1))).join('')+
    put(157,177,`كل خلية احتمالها ١/١٦ · الموافق ${n(r.success)} خلايا`));
  },
  'sample-predict':(r,n)=>svg(seq(20).map(i=>
    `<circle cx="${65+21*(i%10)}" cy="${62+26*Math.floor(i/10)}" r="8" class="${i<r.supports?'q-lab-base':'q-lab-empty'}"/>`
  ).join('')+put(160,132,`موافقون في العينة ${n(r.supports)} من ٢٠`)+
  put(160,167,`التقدير ${n(r.prediction)} لمجتمع عدده ${n(r.population)}`)),
  'solid-match':(r,n)=>{
    const forms=[
      '<path d="M108 70 l24 -23 h70 l-24 23 v70 h-70Z" class="q-lab-unit"/><path d="M178 70 l24 -23 v70 l-24 23Z" class="q-lab-added"/><path d="M108 70 H178" class="axis"/>',
      '<path d="M118 62 V126 C118 151 210 151 210 126 V62" class="q-lab-unit"/><ellipse cx="164" cy="62" rx="46" ry="16" class="q-lab-added"/>',
      '<path d="M163 29 L114 126 C114 149 212 149 212 126Z" class="q-lab-unit"/><path d="M114 126 C114 149 212 149 212 126" class="axis"/><path d="M114 126 C114 105 212 105 212 126" class="measure"/>',
      '<circle cx="162" cy="85" r="52" class="q-lab-unit"/><ellipse cx="162" cy="85" rx="52" ry="15" class="measure"/>'
    ];
    return svg(forms[r.index]+put(160,171,r.attributes[0]));
  },
  'flat-shapes':(r,n)=>{
    if(r.circle) return svg('<circle cx="158" cy="78" r="54" class="q-lab-unit"/>'+put(158,166,'حد منحنٍ'));
    const points=seq(r.sides).map(i=>[158+56*Math.sin(i*2*Math.PI/r.sides),80-56*Math.cos(i*2*Math.PI/r.sides)]);
    return svg(`<polygon points="${points.map(x=>x.join(',')).join(' ')}" class="q-lab-unit"/>`+
      points.map(([x,y])=>dot(x,y)).join('')+put(158,165,`${n(r.sides)} أضلاع مستقيمة`));
  },
  'quadrilateral-edges':r=>{
    const coords=['109,42 204,42 204,137 109,137','79,52 238,52 238,126 79,126',
      '112,47 241,47 204,127 75,127','114,47 197,47 233,127 82,127'][r.index];
    return svg(`<polygon points="${coords}" class="q-lab-unit"/>`+
      (r.index<2?`<path d="M${r.index?79:109} ${r.index?66:56} h14 v-14" class="trace"/>`:'')+
      put(160,169,r.attributes[0]));
  },
  'points-number-line':(r,n)=>{
    const x=i=>35+i*20;
    return svg(line(x(0),94,x(12),94)+seq(13).map(i=>line(x(i),90,x(i),101)+
      (i%2===0?put(x(i),122,n(i)):'')).join('')+line(x(0),146,x(r.number),146,'measure')+
      `<g data-math-drag="0">${dot(x(r.number),94,8)}</g>`+put(x(r.number),71,n(r.number)));
  },
  'line-ray-segment':(r,n)=>{
    const a=97,b=a+15*r.length,left=r.type===0?31:a,right=r.type===1?b:285;
    const arrowLeft=r.type===0?'<path d="M38 83 l-7 7 7 7" class="trace"/>':'';
    const arrowRight=r.type===1?'':'<path d="M278 83 l7 7 -7 7" class="trace"/>';
    return svg(line(left,90,right,90,'trace')+dot(a,90)+dot(b,90)+arrowLeft+arrowRight+
      put(a,70,'أ')+put(b,70,'ب')+put(159,146,`عدد نقاط النهاية ${n(r.endpoints)}`));
  },
  'mirror-fold':(r,n)=>{
    const u=18,x=160,y=77;
    const left=x-r.left*u,right=x+r.right*u;
    return svg(line(x,24,x,139,'trace')+line(left,y,right,y,'measure')+
      directDot(left,y,'data-direct-axis="0:x:160:-18"')+directDot(right,y,'data-direct-axis="1:x:160:18"')+
      seq(13).map(i=>line(x+(i-6)*u,115,x+(i-6)*u,121)).join('')+
      put(left,61,n(r.left))+put(right,61,n(r.right))+put(161,169,r.symmetric?'النقطتان تتطابقان عند الطي':'النقطتان لا تتطابقان عند الطي'));
  },
  construction4:(r,n)=>{
    const x=65,y=143,u=14,dx=r.width*u,dy=r.height*u;
    const ruler=box(x-8,y+7,160,17,'q-lab-empty')+seq(11).map(i=>
      line(x+i*u,y+8,x+i*u,y+13)+(i%2===0?put(x+i*u,y+20,n(i)):'')).join('');
    const rightAngles=r.phase>0?`<path d="M${x+14} ${y} v-14 h-14" class="measure"/>`:'';
    return svg(ruler+line(x,y,x+dx,y,'trace')+(r.phase>0?line(x,y,x,y-dy,'trace'):'')+
      (r.phase===2?line(x,y-dy,x+dx,y-dy,'trace')+line(x+dx,y-dy,x+dx,y,'trace'):'')+rightAngles+
      directDot(x+dx,y,'data-direct-axis="0:x:65:14"')+
      (r.phase>0?directDot(x,y-dy,`data-direct-axis="${r.width===r.height?0:1}:y:143:-14"`):'')+
      put(228,50,`الطول ${n(r.width)} سم`)+put(228,71,`العرض ${n(r.height)} سم`));
  },
  'soil-infiltration':(r,n)=>{
    const top=49, bottom=141, layer=(bottom-top)*r.depth;
    const sand=r.soil?'#9c725a':'#d5aa75';
    return svg(`<rect x="108" y="${top}" width="96" height="${bottom-top}" fill="${sand}"/>`+
      seq(50).map(i=>`<circle cx="${114+((i*17)%83)}" cy="${54+((i*31)%83)}" r="${r.soil?1.4:2.1}" fill="#795c45" stroke="none"/>`).join('')+
      `<rect x="109" y="${top+1}" width="94" height="${Math.max(0,layer-1)}" fill="#63b7cf" fill-opacity=".58"/>`+
      line(109,top+layer,203,top+layer,'measure')+put(157,26,'سطح التربة')+
      put(157,171,`جبهة النفاذ في اللقطة ${n(r.time)} · تمثيل نوعي`));
  },
  'wetland-water':(r,n)=>{
    const surface=86+16*r.index,land='<path d="M24 66 Q71 88 82 131 Q153 168 239 126 L298 66 V152 H24 Z" fill="#bfa47d"/>';
    const pond=`<path d="M${41+18*r.index} ${surface} H${276-18*r.index} L239 126 Q153 168 82 131 Z" fill="#65aabf"/>`;
    return svg(land+pond+put(158,39,'مقطع تعليمي لمستنقع')+
      put(157,175,r.states[r.index]));
  },
  'skin-barrier':r=>{
    const skinX=r.broken?[box(38,76,106,28,'q-lab-added'),box(176,76,106,28,'q-lab-added')].join(''):
      box(38,76,244,28,'q-lab-added');
    const target=r.broken?122:68;
    return svg(skinX+box(38,108,244,39,'q-lab-empty')+
      [135,160,185].map(x=>dot(x,48,4)).join('')+line(160,54,160,target,'measure')+
      (r.broken?dot(160,target,5):line(149,target,171,target,'trace'))+
      put(76,69,'سطح الجلد')+put(158,174,r.broken?'الانقطاع يترك مسارًا محتملًا':'الحاجز مستمر في الرسم'));
  },
  'runoff-path':r=>{
    const floor=r.vegetation?'q-lab-base':'q-lab-empty';
    const rain=r.rain?seq(6).map(i=>line(56+i*19,29,53+i*19,48,'measure')).join(''):'';
    return svg(rain+box(38,86,204,34,floor)+box(242,113,45,29,'q-lab-added')+
      (r.rain?`<path d="M48 72 H${r.vegetation?178:249} l-8 -5 m8 5 -8 5" class="trace"/>`:'')+
      (r.vegetation?r.rain?line(151,71,151,113,'measure'):'':'')+
      put(87,105,r.vegetation?'غطاء نباتي':'رصيف')+put(258,157,'التصريف')+
      put(156,181,r.vegetation?'الشريط يبطئ جريان الماء':'يوضح السهم مسار الماء على السطح'));
  },
  'fossil-imprint':r=>{
    const section=r.phase===0?'<path d="M110 70 Q160 32 212 70 Q162 99 110 70Z" fill="#836c69"/>':
      '<path d="M111 94 Q160 139 212 94Z" fill="#927558"/>';
    return svg(box(38,92,242,60,'q-lab-empty')+section+
      line(38,144,282,144,'q-lab-guide')+put(160,175,r.values[0]));
  },
  'rational-equivalence':(r,n)=>{
    const x=v=>160+23*v,y=97;
    return svg(line(x(-5),y,x(5),y)+seq(11).map(i=>line(x(i-5),y-4,x(i-5),y+4)+
      put(x(i-5),119,n(i-5))).join('')+dot(x(r.decimal),y,5)+
      line(x(r.decimal),61,x(r.decimal),y,'measure')+put(x(r.decimal),48,n(r.decimal))+
      put(160,163,`${n(r.source[0])} ÷ ${n(r.source[1])}`));
  },
  'rational-operation':(r,n)=>{
    const frac=([a,b])=>b===1?n(a):`${n(a)}/${n(b)}`;
    const rows=[`${frac(r.left)} ${r.symbol} (${frac(r.right)})`];
    if(r.reciprocal) rows.push(`${frac(r.left)} × (${frac(r.reciprocal)})`);
    if(r.common) rows.push(r.common.map(frac).join(` ${r.symbol} `));
    rows.push(`${frac(r.parts)} = ${frac(r.result)}`);
    return svg(rows.map((row,i)=>box(52,27+i*51,217,42,i===0?'q-lab-unit':'q-lab-added')+
      put(161,54+i*51,row)).join(''));
  },
  'rational-equation':(r,n)=>{
    const frac=([a,b])=>b===1?n(a):`${n(a)}/${n(b)}`;
    return svg(box(43,31,234,42,'q-lab-unit')+put(160,58,`س + (${frac(r.added)}) = ${frac(r.right)}`)+
      put(160,93,'اطرح الحد المضاف من الطرفين')+box(43,113,234,42,'q-lab-added')+
      put(160,140,`س = ${frac(r.result)}`));
  },
  'root-bounds':(r,n)=>{
    const left=49,right=271,lo=r.low*r.low,hi=r.high*r.high;
    const marker=left+(right-left)*(r.value-lo)/(hi-lo);
    return svg(line(left,94,right,94)+line(left,80,left,103)+line(right,80,right,103)+
      dot(marker,94,5)+line(marker,56,marker,89,'measure')+put(marker,43,n(r.value))+
      put(left,123,`مربع ${n(r.low)} = ${n(lo)}`)+put(right,123,`مربع ${n(r.high)} = ${n(hi)}`)+
      put(160,164,r.exact?`الجذر = ${n(r.low)}`:`الجذر بين ${n(r.low)} و${n(r.high)}`));
  },
  'number-families':r=>{
    const areas=[[91,111,97,31,'طبيعية'],[75,89,126,59,'كلية'],[57,66,165,85,'صحيحة'],[38,43,205,111,'نسبية'],[246,43,66,111,'غير نسبية']];
    return svg(box(23,23,290,137,'q-lab-empty')+put(161,19,'مجموعة الأعداد الحقيقية')+
      areas.map((x,i)=>[x,i]).reverse().map(([[left,top,w,h,label],i])=>
        box(left,top,w,h,r.group===i?'q-lab-added':'q-lab-empty')+put(left+w/2,top+17,label)).join('')+
      put(161,181,`${r.example} · ${r.label}`));
  },
  'percent-models':(r,n)=>{
    const size=13,left=95;
    return svg(seq(100).map(i=>box(left+(i%10)*size,19+Math.floor(i/10)*size,
      size,size,i<r.count?'q-lab-base':'q-lab-empty')).join('')+put(159,178,`${n(r.count)}٪`));
  },
  'coordinate-distance':(r,n)=>{
    const x=58,y=146,u=16,tx=x+r.dx*u,ty=y-r.dy*u;
    return svg(seq(8).map(i=>line(x+i*u,y,x+i*u,y-7*u,'q-lab-guide')+
      line(x,y-i*u,x+7*u,y-i*u,'q-lab-guide')).join('')+
      line(x,y,tx,y)+line(tx,y,tx,ty)+line(x,y,tx,ty,'trace')+
      dot(x,y)+directDot(tx,ty,'data-direct-pair="58:146:16:-16"')+put((x+tx)/2,166,n(r.dx))+put(tx+19,(ty+y)/2,n(r.dy))+
      put(231,27,`المسافة ${n(r.distance)}`));
  },
  'polygon-similarity':(r,n)=>{
    const dimension=Math.max(...r.scaled,...r.original),unit=77/dimension;
    return svg([r.original,r.scaled].map(([a,b,c],i)=>{
      const x=32+i*150,y=119,w=a*unit,h=b*unit;
      return `<path d="M${x} ${y} h${w} l-${w} -${h} Z" class="${i?'q-lab-added':'q-lab-unit'}"/>`+
       put(x+w/2,y+19,n(a))+put(x-14,y-h/2,n(b))+put(x+w/2+14,y-h/2-5,n(c));
    }).join('')+put(159,177,`عامل التشابه ${n(r.factor)}`));
  },
  'transform-grid':(r,n)=>{
    const x=v=>158+7.5*v,y=v=>85-7.5*v;
    const polygon=(points,cls)=>`<polygon class="${cls}" points="${points.map(([a,b])=>`${x(a)},${y(b)}`).join(' ')}"/>`;
    const axis=r.axis===0?line(x(0),y(-9),x(0),y(9),'trace'):
      r.axis===1?line(x(-11),y(0),x(11),y(0),'trace'):'';
    return svg(seq(23).map(i=>line(x(i-11),y(-9),x(i-11),y(9),'q-lab-guide')).join('')+
      seq(19).map(i=>line(x(-11),y(i-9),x(11),y(i-9),'q-lab-guide')).join('')+
      line(x(0),y(-9),x(0),y(9))+line(x(-11),y(0),x(11),y(0))+axis+
      r.original.map(([a,b],i)=>line(x(a),y(b),x(r.image[i][0]),y(r.image[i][1]),'measure')).join('')+
      polygon(r.original,'q-lab-unit')+polygon(r.image,'q-lab-added')+
      (r.dx===undefined?'':directDot(x(r.image[0][0]),y(r.image[0][1]),'data-direct-pair="165.5:77.5:7.5:-7.5"'))+
      put(160,170,`صورة الرأس الأول (${r.image[0].map(n).join('، ')})`));
  },
  'line-angles':(r,n)=>{
    const x=158,y=84,radius=66,deg=r.angle*Math.PI/180;
    const dx=radius*Math.cos(deg),dy=radius*Math.sin(deg);
    const arc=(start,end)=>{
      const a=24, first=[x+a*Math.cos(start),y-a*Math.sin(start)],last=[x+a*Math.cos(end),y-a*Math.sin(end)];
      return `<path d="M${first.join(' ')} A${a} ${a} 0 0 0 ${last.join(' ')}" class="trace"/>`;
    };
    return svg(line(60,y,255,y)+line(x-dx,y+dy,x+dx,y-dy)+arc(0,deg)+arc(Math.PI,Math.PI+deg)+
      put(160,170,`المقابلة ${n(r.angle)}° · المجاورة ${n(r.supplement)}°`));
  },
  'polygon-interior':(r,n)=>{
    const points=seq(r.sides).map(i=>[158+61*Math.sin(i*2*Math.PI/r.sides),83-61*Math.cos(i*2*Math.PI/r.sides)]);
    return svg(`<polygon points="${points.map(x=>x.join(',')).join(' ')}" class="q-lab-unit"/>`+
      points.slice(2,-1).map(([x,y])=>line(points[0][0],points[0][1],x,y,'trace')).join('')+
      put(160,166,`${n(r.triangles)} مثلثات · المجموع ${n(r.total)}°`));
  },
  'figure-symmetry':(r,n)=>{
    const x=160,y=83,angle=r.angle*Math.PI/180, dx=78*Math.cos(angle),dy=78*Math.sin(angle);
    const shapes=[box(92,46,136,74,'q-lab-unit'),box(108,31,104,104,'q-lab-unit'),
      `<polygon points="160,23 ${160+30*Math.sqrt(3)},113 ${160-30*Math.sqrt(3)},113" class="q-lab-unit"/>`];
    return svg(shapes[r.shape]+line(x-dx,y+dy,x+dx,y-dy,'trace')+
      dot(x,y,3)+put(159,173,r.isAxis?'خط تماثل':'اتجاه خارج محاور التماثل'));
  },
  'partial-sums-properties':(r,n)=>svg(box(48,34,218,47,'q-lab-unit')+
    put(161,64,`${n(r.left)} + ${n(r.right)}`)+line(160,81,160,100,'measure')+
    box(48,104,218,42,'q-lab-added')+put(160,130,`${n(r.first)} + ${n(r.other)} = ${n(r.total)}`)+
    put(160,171,'اجمع الزوج أولًا، ثم أضف العدد الباقي')),
  'estimate-sums':(r,n)=>{
    const sign=r.subtract?'−':'+';
    return svg(['الأصل',r.roundingLabel??'إلى أقرب عشرة'].map((label,i)=>{
      const [a,b]=i?r.rounded:[r.a,r.b];
      return put(160,29+i*78,label)+box(49,40+i*78,222,38,i?'q-lab-added':'q-lab-unit')+
        put(160,64+i*78,`${n(a)} ${sign} ${n(b)} = ${n(i?r.approx:r.exact)}`);
    }).join('')+(r.usesExact===undefined?'':box(52,r.usesExact?77:155,216,4,'q-lab-base')));
  },
  'frequency-table':(r,n)=>{
    const marks=(count,x,y)=>seq(count).map(i=>line(x+i*9,y-16,x+i*9,y,'trace')).join('');
    return svg(r.names.map((name,i)=>{
      const y=62+i*40;
      return box(40,y-23,240,37,'q-lab-unit')+put(91,y,name)+marks(r.counts[i],147,y+1)+put(247,y,n(r.counts[i]));
    }).join('')+put(161,178,`المجموع ${n(r.votes.length)} اختيارات`));
  },
  'coin-outcomes':(r,n)=>svg(['وجه','كتابة'].map((label,i)=>put(47,74+i*46,label)+seq(r.spaces).map(j=>
    box(76+42*j,48+i*46,40,40,'q-lab-unit')+put(96+42*j,74+i*46,`${n(j+1)}،${i?'ك':'و'}`)
  ).join('')).join('')+seq(r.spaces).map(i=>put(96+42*i,32,n(i+1))).join('')+
    put(162,158,`${n(r.count)} أزواج ممكنة`)),
  'probability-bag':(r,n)=>svg('<path d="M102 48 Q72 96 87 145 H233 Q248 96 218 48 Z" fill="none" class="axis"/>'+
    seq(8).map(i=>`<circle cx="${110+(i%4)*33}" cy="${89+33*Math.floor(i/4)}" r="11"
      fill="${i<r.red?'#bd5554':'#4f84ad'}"/>`).join('')+
    put(161,29,'كيس في النموذج يمكن السحب منه دون نظر')+
    put(157,173,`أحمر ${n(r.red)} · أزرق ${n(r.blue)}`)),
  'divide-tens':(r,n)=>svg(box(36,33,248,49,'q-lab-unit')+put(160,64,`${n(r.base)} ÷ ${n(r.divisor)} = ${n(r.part)}`)+
    put(159,106,`نوسّع المقسوم والناتج بعامل ${n(10**r.zeros)}`)+box(36,124,248,46,'q-lab-added')+
    put(160,152,`${n(r.whole)} ÷ ${n(r.divisor)} = ${n(r.quotient)}`)),
  'division-estimate':(r,n)=>svg(box(42,29,236,44,'q-lab-unit')+put(158,56,`المقسوم ${n(r.amount)}`)+
    line(158,73,158,99,'measure')+box(42,101,236,50,'q-lab-added')+
    put(158,132,`${n(r.compatible)} ÷ ${n(r.divisor)} = ${n(r.estimate)}`)+
    put(157,180,'نقسم عددًا قريبًا يقبل القسمة بسهولة')),
  'division-zero':(r,n)=>{
    const head=['المنزلة','الجزء المقسوم','رقم الناتج'];
    return svg(head.map((label,i)=>put(61+99*i,26,label)).join('')+
      r.steps.map((step,i)=>['مئات','عشرات','آحاد'].slice(i,i+1).concat(step.partial,step.digit).map((value,c)=>
        box(12+c*99,37+i*36,98,34,i===1?'q-lab-added':'q-lab-unit')+
        put(61+c*99,59+i*36,typeof value==='string'?value:n(value))).join('')).join('')+
      put(160,175,`المقسوم عليه ${n(r.divisor)} · الناتج ${n(r.quotient)}`));
  },
  'kite-diagonals':(r,n)=>{
    const y=70,halfWidth=r.width*7,upper=r.height*(r.shape?5:7),lower=r.height*14-upper;
    return svg(`<polygon points="${160-halfWidth},${y} 160,${y-upper} ${160+halfWidth},${y} 160,${y+lower}" class="q-lab-unit"/>`+
      line(160-halfWidth,y,160+halfWidth,y,'trace')+line(160,y-upper,160,y+lower,'measure')+
      '<path d="M160 59 h11 v11" class="axis" fill="none"/>'+
      `<g data-direct-axis="0:x:160:7"><circle cx="${160+halfWidth}" cy="${y}" r="12" class="q-direct-hit"/>${dot(160+halfWidth,y,5)}</g>`+
      `<g data-direct-axis="1:y:${y}:${r.shape?9:7}"><circle cx="160" cy="${y+lower}" r="12" class="q-direct-hit"/>${dot(160,y+lower,5)}</g>`+
      put(160,174,`المساحة ${n(r.area)} سم²`));
  },
  'composite-area':(r,n)=>{
    const u=14,x=160-r.width*u/2,y=20,w=r.width*u,h=r.height*u,cut=r.cut*u;
    const units=seq(r.height).map(i=>seq(i<2?r.width-r.cut:r.width).map(j=>box(x+j*u,y+i*u,u,u,'q-lab-unit')).join('')).join('');
    return svg(units+box(x+w-cut,y,cut,2*u,'q-lab-guide')+
      put(160,y+h+24,`${n(r.width*r.height)} − ${n(r.cut*2)} = ${n(r.area)} سم²`));
  },
  'solid-parts':(r,n)=>{
    const layouts=[
      [[[95,54],[176,54],[211,32],[132,32],[95,133],[176,133],[211,111]],[[0,1,5,4],[1,2,6,5],[0,3,2,1]]],
      [[[92,63],[132,29],[167,65],[92,131],[132,97],[167,133]],[[0,1,2],[0,2,5,3],[2,1,4,5]]],
      [[[90,109],[170,139],[220,107],[142,79],[152,27]],[[0,3,4],[3,2,4],[0,1,4],[1,2,4]]]
    ];
    const [points,faces]=layouts[r.index];
    return svg(faces.map((face,i)=>`<polygon points="${face.map(j=>points[j].join(',')).join(' ')}" class="${i%2?'q-lab-added':'q-lab-unit'}"/>`).join('')+
      put(160,174,`${n(r.faces)} أوجه · ${n(r.edges)} أحرف · ${n(r.vertices)} رؤوس`));
  },
  'pyramid-cone':(r,n)=>{
    const edge=7*r.length,top=128-8*r.height,center=151;
    const base=r.shape?`<ellipse cx="${center}" cy="128" rx="${edge}" ry="11" class="q-lab-unit"/>`:
      `<path d="M${center-edge} 128 l${edge} -16 ${edge} 16 -${edge} 16 Z" class="q-lab-unit"/>`;
    return svg(base+line(center-edge,128,center,top)+line(center+edge,128,center,top)+line(center,top,center,128,'measure')+
      put(center+60,top+(128-top)/2,`${n(r.height)} سم`)+
      put(155,171,r.shape?'قياس القاعدة = نصف قطر الدائرة':'قياس القاعدة = طول ضلع المربّع'));
  },
  'surface-net':(r,n)=>{
    if(r.shape) {
      const factor=6,rad=r.base*factor,w=r.perimeter*factor,h=r.height*factor,top=90-h/2;
      return svg(box(160-w/2,top,w,h,'q-lab-unit')+
        `<circle cx="160" cy="${top-rad}" r="${rad}" class="q-lab-added"/><circle cx="160" cy="${top+h+rad}" r="${rad}" class="q-lab-added"/>`+
        put(160,186,`الطول الأفقي ${n(r.perimeter)} سم تقريبًا`));
    }
    const u=14,h=r.height*u,w=r.base*u,b=2*u,left=160-w-b,top=94-h/2;
    let x=left;
    return svg([w,b,w,b].map(v=>{const facet=box(x,top,v,h,'q-lab-unit');x+=v;return facet;}).join('')+
      box(left,top-b,w,b,'q-lab-added')+box(left,top+h,w,b,'q-lab-added')+put(160,181,'أربعة مستطيلات جانبية وقاعدتان'));
  },
  'pyramid-surface':(r,n)=>{
    const center=160,y=84,u=6,h=r.slant*u,a=r.base*u/2;
    const vertices=[[center-a,y-a],[center+a,y-a],[center+a,y+a],[center-a,y+a]];
    const tips=[[center,y-a-h],[center+a+h,y],[center,y+a+h],[center-a-h,y]];
    return svg(vertices.map((point,i)=>`<polygon class="q-lab-added" points="${[point,tips[i],vertices[(i+1)%4]].map(x=>x.join(',')).join(' ')}"/>`).join('')+
      box(center-a,y-a,2*a,2*a,'q-lab-unit')+line(center,y-a,center,y-a-h,'measure')+
      put(160,173,`الارتفاع المائل ${n(r.slant)} سم · ضلع القاعدة ${n(r.base)} سم`));
  },
  'measure-sphere':(r,n)=>{
    const radius=8*r.radius;
    return svg(`<circle cx="150" cy="79" r="${radius}" class="q-lab-unit"/><ellipse cx="150" cy="79" rx="${radius}" ry="${radius/3}" class="measure"/>`+
      line(150,79,150+radius,79,'trace')+dot(150,79,3)+
      put(155,157,`نصف القطر ${n(r.radius)} سم`)+put(155,180,'مقطع يمرّ بالمركز'));
  },
  'matter-properties':(r,n)=>{
    const width=36+Math.cbrt(r.volume)*6;
    return svg(box(160-width/2,101-width,width,width,r.sample===0?'q-lab-base':'q-lab-added')+
      box(108,103,104,16,'q-lab-unit')+box(90,119,140,36,'q-lab-empty')+
      put(160,143,`${n(r.mass)} جرامًا`)+put(160,177,`حجم العينة ${n(r.volume)} سم³`));
  },
  'work-energy':(r,n)=>{
    const x=49+r.distance*36,tip=x+8+r.force*2;
    return svg(line(38,102,285,102)+`<g data-work-handle>${box(x-18,72,36,29,'q-lab-unit')}${box(x-20,63,40,43,'q-lab-hit')}</g>`+
      line(x+8,53,tip,53,'trace')+`<path d="M${tip-5} 48 L${tip} 53 l-5 5" class="trace"/>`+
      put(155,32,`قوة السحب ${n(r.force)} نيوتن`)+line(49,133,x,133,'measure')+
      put(160,159,`الإزاحة ${n(r.distance)} م`));
  },
  'lunar-phases':(r,n)=>{
    const orbitX=92,orbitY=81,o=43,angle=r.phase*Math.PI/4;
    const mX=orbitX+o*Math.cos(angle),mY=orbitY-o*Math.sin(angle),radius=32;
    const waxing=r.phase<4,cx=243,cy=81;
    const middle=Math.abs(Math.cos(angle))*radius;
    const top=cy-radius,bottom=cy+radius;
    const terminator=Math.abs(middle)<1e-6?`L${cx} ${top}`:
      `A${middle} ${radius} 0 0 ${(r.percent>50)===waxing?1:0} ${cx} ${top}`;
    const lit=r.phase===0?'':r.phase===4?`<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#edd18e"/>`:
      `<path d="M${cx} ${top} A${radius} ${radius} 0 0 ${waxing?1:0} ${cx} ${bottom} ${terminator} Z" fill="#edd18e"/>`;
    return svg(`<circle cx="${orbitX}" cy="${orbitY}" r="${o}" fill="none" stroke="#79928f" stroke-dasharray="3 3"/>
      <circle cx="${orbitX}" cy="${orbitY}" r="12" fill="#3e8ebd"/>
      <circle cx="${mX}" cy="${mY}" r="7" fill="#263c54"/>
      <path d="M${mX} ${mY-7} A7 7 0 0 1 ${mX} ${mY+7} Z" fill="#edd18e"/>
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="#263c54"/>`+lit+
      put(104,24,'الضوء قادم من اليمين')+put(92,149,'موقع القمر حول الأرض')+
      put(cx,132,`الجزء المرئي المضيء ${n(r.percent)}٪`)+put(cx,153,r.label)+put(158,179,'رسم تعليمي غير مقياسي'));
  },
  'light-years':(r,n)=>{
    const x=44+r.years*19;
    return svg(line(44,98,278,98)+seq(13).map(i=>line(44+19*i,94,44+19*i,102)+
      (i%2===0?put(44+19*i,120,n(i)):'')).join('')+
      line(44,98,x,98,'trace')+dot(44,78,8)+dot(x,78,5)+put(45,60,'الأرض')+put(x,58,'النجم')+
      put(163,149,'سنة ضوئية على مقياس المسافة')+put(160,176,`زمن الوصول ${n(r.years)} سنوات`));
  },
  'sound-pitch':(r,n)=>{
    const trace=seq(257).map(i=>`${34+i*0.94},${83-32*Math.sin(Math.PI*2*r.cycles*i/256)}`).join(' ');
    return svg(line(34,83,279,83,'q-lab-guide')+line(34,131,274,131)+
      `<polyline points="${trace}" class="trace"/>`+put(36,151,'٠')+put(260,151,'١٠ ملّي ثانية')+
      put(159,178,`${n(r.cycles)} دورات في النافذة الزمنية نفسها`));
  },
  'air-altitude':(r,n)=>{
    const y=145-r.altitude*0.035;
    const width=(r.pressure-60)*2.5;
    return svg(line(49,41,49,146)+seq(4).map(i=>line(49,145-i*35,55,145-i*35)+put(24,149-i*35,n(i))).join('')+
      dot(49,y,5)+line(54,y,111,y,'measure')+box(142,72,width,25,'q-lab-added')+
      put(57,24,'ارتفاع (كم)')+put(192,119,'ضغط الهواء')+put(192,147,`${n(Math.round(r.pressure*10)/10)} كيلوباسكال`));
  },
  'paired-bars':(r,n)=>{
    const labels=['اليوم ١','اليوم ٢','اليوم ٣'];
    return svg(seq(6).map(i=>line(39,139-20*i,283,139-20*i,'q-lab-guide')+put(26,143-20*i,n(i*2))).join('')+
      labels.map((label,i)=>{
        const x=61+78*i,a=r.first[i]*10,b=r.second[i]*10;
        return box(x,139-a,22,a,'q-lab-unit')+box(x+25,139-b,22,b,'q-lab-added')+put(x+24,158,label);
      }).join('')+box(59,172,11,11,'q-lab-unit')+put(104,182,'الصف الأول')+
      box(174,172,11,11,'q-lab-added')+put(224,182,'الصف الثاني'));
  },
  'equation-blocks':(r,n)=>{
    const unit=13,left=41;
    const row=(count,y,highlight)=>seq(count).map(i=>box(left+i*unit,y,unit-1,22,i<highlight?'q-lab-added':'q-lab-unit')).join('');
    return svg(put(159,33,`المجموع ${n(r.total)}`)+row(r.total,47,r.known)+
      put(159,105,`بعد طرح ${n(r.known)} من الجانبين`)+row(r.unknown,116,0)+
      put(159,167,`س = ${n(r.unknown)}`));
  },
  'coordinate-point':(r,n)=>{
    const x=value=>63+20*value,y=value=>153-15*value;
    return svg(seq(9).map(i=>line(x(i),y(0),x(i),y(8),'q-lab-guide')+
      line(x(0),y(i),x(8),y(i),'q-lab-guide')+put(x(i),y(0)+17,n(i))+
      (i?put(x(0)-17,y(i)+4,n(i)):'' )).join('')+
      line(x(0),y(0),x(8)+10,y(0))+line(x(0),y(0),x(0),y(8)-10)+
      line(x(0),y(0),x(r.column),y(0),'trace')+line(x(r.column),y(0),x(r.column),y(r.row),'measure')+
      directDot(x(r.column),y(r.row),'data-direct-pair="63:153:20:-15"')+put(227,24,'الرأسي')+put(270,172,'الأفقي'));
  },
  'line-construction':(r,n)=>{
    const left=38,right=282,baseline=128,pointX=r.parallel?150:left+25*r.position;
    const pointY=r.parallel?baseline-16*r.position:baseline;
    let aid='';
    if(r.phase>0) {
      aid=r.parallel?line(pointX,pointY,pointX,baseline,'measure'):
        `<path d="M${pointX} ${baseline-17} h17 v17" class="trace" fill="none"/>`;
    }
    if(r.phase===2) aid+=r.parallel?line(left,pointY,right,pointY,'trace'):line(pointX,24,pointX,baseline+15,'trace');
    return svg(line(left,baseline,right,baseline)+aid+
      directDot(pointX,pointY,r.parallel?'data-direct-axis="0:y:128:-16"':'data-direct-axis="0:x:38:25"')+put(154,176,
      r.parallel?`الفاصل الرأسي ${n(r.position)} وحدات`:'المستقيم المرجعي أفقي في هذا النموذج'));
  },
  'mixed-number':(r,n)=>{
    const left=160-(r.whole+1)*61/2;
    return svg(seq(r.whole+1).map(i=>seq(4).map(j=>box(left+i*61+(j%2)*24,46+Math.floor(j/2)*24,
      23,23,i<r.whole||j<r.parts?'q-lab-base':'q-lab-empty')).join('')).join('')+
      put(160,127,`${n(r.whole)} وحدات كاملة و${n(r.parts)} من أربعة`)+
      put(160,163,`مجموع الأجزاء الملوّنة ${n(r.numerator)}`));
  },
  'decimal-measure':(r,n)=>{
    const x=value=>44+(value-40)*7.6;
    const [a,b]=r.markers;
    return svg(line(x(40),86,x(70),86)+seq(31).map(i=>line(x(40+i),i%5?83:78,x(40+i),i%5?89:94)+
      (i%10===0?put(x(40+i),112,n(2+(40+i)/100)):'' )).join('')+
      line(x(a),60,x(a),86,'trace')+put(x(a),49,n(2+a/100))+
      line(x(b),86,x(b),139,'measure')+put(x(b),159,n(2+b/100)));
  },
  'earth-rotation':(r,n)=>{
    const cx=120,cy=86,radius=57, angle=r.hour*Math.PI/12;
    const x=cx-radius*Math.cos(angle), y=cy+radius*Math.sin(angle);
    return svg(`<circle cx="${cx}" cy="${cy}" r="${radius}" class="q-lab-added"/>`+
      `<path d="M120 29 A57 57 0 0 0 120 143 Z" fill="#263c54"/>`+
      [55,86,117].map(y=>line(276,y,188,y,'measure')+
        `<path d="M194 ${y-4} L187 ${y} l7 4" fill="none" class="axis"/>`).join('')+
      `<circle cx="${x}" cy="${y}" r="6" fill="#e8a83e" stroke="#172d3b" stroke-width="2"/>`+
      put(243,35,'أشعة الشمس')+put(115,168,`الموقع المحدد · ${r.part}`));
  },
  'surface-friction':(r,n)=>{
    const stop=42+r.meters*7;
    return svg(line(42,100,285,100)+seq(9).map(i=>line(42+28*i,100,42+28*i,108)+put(42+28*i,123,n(i*4))).join('')+
      seq(r.surface+1).map(i=>line(42,104+2*i,285,104+2*i,'q-lab-guide')).join('')+
      box(stop-16,69,32,20,'q-lab-unit')+
      `<circle cx="${stop-9}" cy="94" r="5" class="filled"/><circle cx="${stop+9}" cy="94" r="5" class="filled"/>`+
      line(42,143,stop,143,'trace')+put(160,171,`يتوقف بعد ${n(r.meters)} م في النموذج`));
  },
  'heat-contact':(r,n)=>{
    const body=(x,letter,value,color)=>`<rect x="${x}" y="60" width="83" height="74" rx="8" fill="${color}" opacity="${0.35+Math.abs(value-40)/31}"/>`+
      put(x+42,89,letter)+put(x+42,115,`${n(value)} °س`);
    return svg(body(44,'أ',r.hot,'#e6a450')+body(193,'ب',r.cool,'#70b8cc')+
      box(127,88,66,18,'q-lab-empty')+line(135,96,185,96,'trace')+
      '<path d="M176 89 l9 7 -9 7" fill="none" class="trace"/>'+
      put(160,35,'جسمان متصلان ومعزولان')+put(160,168,'اتجاه انتقال الحرارة'));
  },
  'lens-focus':(r,n)=>{
    const center=106,y=84,focus=center+r.focal*16,screen=center+r.screen*16;
    const rays=[-24,0,24].map(dy=>{
      const end=dy===0?screen:Math.min(screen,center+(1+50/Math.abs(dy))*(focus-center));
      const tail=y+dy*(1-(end-center)/(focus-center));
      return `<path d="M25 ${y+dy} H${center} L${end} ${tail}" fill="none" stroke="#ad6e23" stroke-width="2"/>`;
    }).join('');
    const spots=r.gap===0?dot(screen,y,6):[-8*r.gap,0,8*r.gap].filter(dy=>Math.abs(dy)<=50).map(dy=>dot(screen,y+dy,3)).join('');
    return svg(line(24,y,295,y,'q-lab-guide')+
      `<g data-lens-screen>${box(screen-4,31,8,106,'q-lab-base')}${box(screen-12,27,24,116,'q-lab-hit')}</g>`+
      rays+`<ellipse cx="${center}" cy="${y}" rx="11" ry="49" fill="#9ad1da" fill-opacity=".42" stroke="#48839a"/>`+
      spots+line(center,145,screen,145,'measure')+line(center,139,center,151)+line(screen,139,screen,151)+
      put((center+screen)/2,174,`${n(r.screen)} سم`)+put(53,31,'أشعة متوازية'));
  },
  'lung-volume':r=>{
    const spread=r.expands?10:0, base=r.expands?143:127;
    const lung=(sign)=>`<path d="M${160+13*sign} 55 Q${160+(59+spread)*sign} 60 ${160+(61+spread)*sign} ${base-14}
      Q${160+40*sign} ${base+6} ${160+13*sign} ${base-6} Z" fill="#d38388" stroke="#934f61" stroke-width="2"/>`;
    const flow=r.expands?'M160 12 V43 m-6 -8 l6 8 6 -8':'M160 43 V12 m-6 8 l6 -8 6 8';
    const width=r.expands?78:69;
    return svg(`<path d="M139 47 Q${160-width} 44 ${160-width} ${base+1} M181 47 Q${160+width} 44 ${160+width} ${base+1}" class="measure" fill="none"/>`+
      lung(-1)+lung(1)+
      '<path d="M160 36 V62 l-21 18 m21 -18 l21 18" fill="none" stroke="#743f51" stroke-width="6"/>'+
      `<g data-direct-axis="0:y:146:-32"><path d="M80 ${base+8} Q160 ${base-(r.expands?8:37)} 240 ${base+8}" class="trace" fill="none"/>
        <circle cx="160" cy="${r.expands?143:112}" r="13" class="q-direct-hit"/>
        <circle cx="160" cy="${r.expands?143:112}" r="5" class="highlight"/></g>`+
      `<path d="${flow}" class="measure" fill="none"/>`+put(157,179,'الحجاب الحاجز'));
  },
  'arm-motion':(r,n)=>{
    const x=125,y=99, angle=r.angle*Math.PI/180, fx=x+70*Math.sin(angle),fy=y-70*Math.cos(angle);
    const attachmentX=x+18*Math.sin(angle),attachmentY=y-18*Math.cos(angle);
    const arcX=x+21*Math.sin(angle),arcY=y-21*Math.cos(angle);
    const muscle=(anchor,bend,cls)=>`<path d="M${anchor} 45 Q${bend} 78 ${attachmentX} ${attachmentY}" fill="none" class="${cls}"/>`;
    return svg(`<path d="M${x} 29 V${y} L${fx} ${fy}" stroke="#aaa08a" stroke-width="10" fill="none" stroke-linecap="round"/>`+
      (r.highlight?muscle(x+9,x+28,r.phase===0?'trace':'q-lab-guide')+
        muscle(x-9,x-26,r.phase===1?'trace':'q-lab-guide'):
        `<path d="M${x} ${y-21} A21 21 0 0 1 ${arcX} ${arcY}" class="measure" fill="none"/>`)+
      dot(x,y,5)+put(72,104,'المرفق')+put(235,88,`${n(r.angle)}°`)+
      put(177,182,r.highlight?'مسار العضلة المشدودة مبين بخط متصل':'مقطع جانبي للحركة عند المفصل'));
  },
  'rational-order':(r,n)=>{
    const x=v=>160+119*v;
    return svg(line(x(-1),89,x(1),89)+seq(9).map(i=>{
      const tick=i/4-1;
      return line(x(tick),84,x(tick),94)+(i%2===0?put(x(tick),113,n(tick)):'');
    }).join('')+line(x(r.left),61,x(r.left),89,'trace')+line(x(r.right),89,x(r.right),132,'measure')+
      put(x(r.left),55,`${n(r.a)}/٤`)+put(x(r.right),151,`${n(r.b)}/٨`));
  },
  'ratio-table':(r,n)=>{
    const fmt=value=>typeof value==='number'?n(Math.round(value*100)/100):value;
    const columns=r.head.map((_,i)=>r.rows.map(row=>typeof row[i]==='number'?row[i]:0));
    const span=columns.map(column=>Math.max(1,...column.map(Math.abs)));
    const signed=columns.map(column=>column.some(v=>v<0));
    return svg(r.head.map((label,i)=>put(88+145*i,40,label)).join('')+
      r.rows.map((row,j)=>row.map((value,i)=>box(17+145*i,53+50*j,142,49,j===0?'q-lab-unit':'q-lab-added')+
      put(88+145*i,76+50*j,fmt(value))+
      (typeof value==='number'?box(32+145*i+(signed[i]?56:0)+
        Math.min(0,value)/span[i]*56,88+50*j,Math.abs(value)/span[i]*(signed[i]?56:112),4,'q-lab-base'):'')).join('')).join('')+
      put(160,174,'قارن الأطوال داخل كل عمود'));
  },
  'drawing-scale':(r,n)=>{
    const left=48, step=27, right=left+r.cm*step;
    return svg(line(left,67,right,67,'trace')+line(left,119,right,119,'measure')+
      seq(r.cm+1).map(i=>line(left+step*i,62,left+step*i,72)+line(left+step*i,114,left+step*i,124)).join('')+
      put(158,43,`${n(r.cm)} سم على الخريطة`)+put(158,145,`${n(r.distance)} كم في الواقع`)+
      put(158,176,`كل ١ سم يمثّل ${n(r.km)} كم`));
  },
  'like-terms':(r,n)=>{
    const rows=[[r.a,r.b],[r.total,0]];
    return svg(rows.map(([a,b],j)=>seq(a+b).map(i=>
      box(29+i*21,28+j*81,20,33,i<a?'q-lab-base':'q-lab-added')).join('')+
      put(160,83+j*81,j?`${n(r.total)}س + ${n(r.c)}`:`${n(r.a)}س + ${n(r.b)}س + ${n(r.c)}`)).join(''));
  },
  algebra:(r,n)=>{
    const angle=Math.max(-13,Math.min(13,(r.left-r.right)*-.9));
    const equation=`${n(r.a)}س + ${n(r.b)} = ${r.c?n(r.c)+'س + ':''}${n(r.d)}`;
    return svg(put(160,30,equation)+'<path d="M141 144L160 106L179 144Z" class="q-lab-unit"/>'+
      `<g transform="rotate(${angle} 160 109)">${line(55,109,265,109,'trace')}
      ${box(59,71,65,37,'q-lab-added')}${box(196,71,65,37,'q-lab-unit')}
      ${put(91,85,'الأول')}${put(91,102,n(r.left))}${put(228,85,'الثاني')}${put(228,102,n(r.right))}</g>`+
      line(45,171,273,171)+directDot(45+22.8*r.trial,171,'data-direct-axis="3:x:45:22.8"')+
      put(68,159,'صفر')+put(251,159,'عشرة'));
  },
  pie:(r,n)=>{
    const x=150,y=83,radius=58,angle=r.degrees*Math.PI/180;
    return svg(`<circle cx="${x}" cy="${y}" r="${radius}" class="q-lab-unit"/>`+
      `<path d="M${x} ${y} v-${radius} A${radius} ${radius} 0 ${r.degrees>180?1:0} 1 ${x+radius*Math.sin(angle)} ${y-radius*Math.cos(angle)} Z" class="q-lab-base"/>`+
      put(151,164,`الفئة الأولى ${n(r.percent)}٪ · ${n(r.degrees)}°`));
  },
  'box-plot':(r,n)=>{
    const x=v=>37+12.8*v,y=88;
    const [low,q1,med,q3,high]=r.summary;
    return svg(line(x(0),136,x(20),136)+seq(5).map(i=>line(x(i*5),132,x(i*5),140)+put(x(i*5),158,n(i*5))).join('')+
      line(x(low),y,x(high),y)+box(x(q1),64,x(q3)-x(q1),48,'q-lab-unit')+
      [low,med,high].map(v=>line(x(v),66,x(v),110,'trace')).join('')+
      put(160,34,r.data.map(n).join('، ')));
  },
  stem:(r,n)=>svg(put(68,39,'الساق')+put(195,39,'الأوراق المرتبة')+line(107,52,107,158)+
    r.rows.map((row,i)=>put(68,77+i*35,n(i+1))+put(194,77+i*35,row.map(n).join('   '))).join('')+
    put(166,179,'المفتاح · ٢ | ٤ يعرض ٢٤')),
  outcomes:(r,n)=>svg(seq(r.food).map(i=>put(55,67+i*29,`صنف ${n(i+1)}`)+
    seq(r.drinks).map(j=>box(84+54*j,46+i*29,52,27,(i+j)%2?'q-lab-unit':'q-lab-added')+
    put(110+54*j,65+i*29,`${n(i+1)}،${n(j+1)}`)).join('')).join('')+
    seq(r.drinks).map(j=>put(110+54*j,33,`مشروب ${n(j+1)}`)).join('')),
  'column-calculation':(r,n)=>{
    const cols=['آحاد','عشرات','مئات'];
    const displays=r.operator==='+'?r.carry:r.adjusted;
    return svg(cols.map((label,i)=>{
      const x=218-i*66;
      const beads=seq(Math.min(19,displays[i])).map(j=>
        dot(x-20+(j%10)*4.4,153+Math.floor(j/10)*6,1.55,'filled')).join('');
      return put(x,25,label)+put(x,51,r.operator==='+'&&!displays[i]?'':n(displays[i]))+beads+
        put(x,76,n(r.top[i]))+put(x,105,n(r.bottom[i]));
    }).join('')+put(45,105,r.operator)+line(50,116,255,116)+put(151,146,n(r.total))+
    put(151,175,r.operator==='+'?'السطر العلوي وحدات مجمّعة':'السطر العلوي بعد إعادة التجميع'));
  },
  'partial-product':(r,n)=>{
    const width=100,height=41;
    return svg(r.partsA.map((a,i)=>put(102+i*width,35,n(a))).join('')+
      r.partsB.map((b,j)=>put(35,78+j*height,n(b))+r.partsA.map((a,i)=>
        box(53+i*width,51+j*height,width,height,(i+j)%2?'q-lab-added':'q-lab-unit')+
        put(102+i*width,73+j*height,n(a*b))+
        box(63+i*width,82+j*height,80*a*b/Math.max(1,...r.partials),3,'q-lab-base')).join('')).join('')+
      put(153,172,`المجموع ${n(r.total)}`));
  },
  angle:(r,n)=>{
    const x=160,y=139,rad=Math.PI*r.angle/180;
    return svg(line(x,y,x+105,y)+line(x,y,x+105*Math.cos(rad),y-105*Math.sin(rad))+
      `<path d="M ${x+46} ${y} A46 46 0 0 0 ${x+46*Math.cos(rad)} ${y-46*Math.sin(rad)}" class="trace"/>`+
      `<g data-direct-axis="0:angle:0:1"><circle cx="${x+105*Math.cos(rad)}" cy="${y-105*Math.sin(rad)}" r="15" class="q-direct-hit"/>
        ${dot(x+105*Math.cos(rad),y-105*Math.sin(rad),6)}</g>`+
      put(160,175,`${n(r.angle)}° · ${r.type}`));
  },
  sides:(r,n)=>{
    const left=112, bottom=144, u=12;
    const x=(r.b*r.b+r.a*r.a-r.c*r.c)/(2*r.a), y=Math.sqrt(Math.max(0,r.b*r.b-x*x));
    return svg(`<path d="M${left} ${bottom} H${left+r.a*u} L${left+x*u} ${bottom-y*u} Z" class="q-lab-unit"/>`+
      put(left+r.a*u/2,165,n(r.a))+put(left+x*u/2-8,bottom-y*u/2-5,n(r.b))+
      put(left+(x+r.a)*u/2+10,bottom-y*u/2-5,n(r.c)));
  },
  ruler:(r,n)=>{
    const left=40,step=2;
    return svg(box(35,72,250,38,'q-lab-unit')+seq(121).map(i=>
      line(left+i*step,72,left+i*step,i%10===0?94:i%5===0?86:80)+
      (i%20===0?put(left+i*step,104,n(i/10)):'')
    ).join('')+line(left,56,left+r.toUnit*step,56,'trace')+
      `<g data-direct-axis="0:x:40:20"><rect x="39" y="40" width="245" height="30" class="q-direct-hit"/>
        ${dot(left+r.toUnit*step,56,7)}</g>`+put(164,139,'التدريج بالسنتيمتر'));
  },
  cylinder:(r,n)=>{
    const y=147-r.toUnit/20;
    return svg(box(126,y,58,147-y,'q-lab-base')+
      `<path class="axis" d="M125 36 V147 H185 V36"/>`+
      seq(5).map(i=>line(168,147-i*25,185,147-i*25)+put(221,151-i*25,n(i*500))).join('')+
      `<g data-direct-axis="0:y:147:-12.5"><rect x="109" y="30" width="88" height="122" class="q-direct-hit"/>
        ${line(129,y,181,y,'trace')}</g>`+put(218,30,'مل')+put(160,173,`${n(r.toUnit)} مل`));
  },
  scale:(r,n)=>svg(box(63,89,194,57,'q-lab-empty')+box(40,78,240,13,'q-lab-unit')+
    `<g data-direct-axis="0:x:40:30"><rect x="39" y="43" width="242" height="45" class="q-direct-hit"/>
    ${seq(8).map(i=>box(43+30*i,48,24,28,i<r.value*2?'q-lab-added':'q-lab-empty')).join('')}</g>`+
    put(160,34,'كل قطعة نصف كيلوجرام')+put(160,124,`${n(r.value)} كجم`)),
  clocks:(r,n)=>{
    const dial=(center,minutes)=>{
      const hour=(minutes%720)/720*Math.PI*2, min=(minutes%60)/60*Math.PI*2,cy=80;
      const endpoint=[center+36*Math.sin(min),cy-36*Math.cos(min)];
      return `<circle cx="${center}" cy="${cy}" r="46" class="q-lab-unit"/>`+
        seq(12).map(t=>{const a=t*Math.PI/6;return line(center+41*Math.sin(a),cy-41*Math.cos(a),center+46*Math.sin(a),cy-46*Math.cos(a));}).join('')+
        line(center,cy,center+24*Math.sin(hour),cy-24*Math.cos(hour))+line(center,cy,...endpoint,'trace')+
        (center===231?`<g data-direct-axis="0:clock:231:80"><circle cx="${endpoint[0]}" cy="${endpoint[1]}" r="13"
          class="q-direct-hit"/>${dot(...endpoint,5)}</g>`:'');
    };
    return svg(dial(89,r.start)+dial(231,r.end)+put(89,148,'البداية')+put(231,148,'النهاية')+put(160,174,`المدة ${n(r.duration)} دقيقة`));
  },
  histogram:(r,n)=>svg(line(38,145,282,145)+r.counts.map((freq,i)=>
    box(40+i*60,145-freq*16,60,freq*16,'filled')+put(70+i*60,139-freq*16,n(freq))
  ).join('')+seq(5).map(i=>put(40+i*60,164,n(10+5*i))).join('')+put(160,185,'القراءة · نهاية الفئة غير مشمولة')),
  'number-line':(r,n)=>{
    const x=v=>40+(v-r.min)*240/(r.max-r.min);
    const ticks=seq(r.count+1).map(i=>{
      const v=r.min+(r.max-r.min)*i/r.count;
      const label=r.fractionTicks&&i>0&&i<r.count?`${n(i)}/${n(r.count)}`:n(v);
      return line(x(v),130,x(v),140)+(r.count<=6||i%2===0?put(x(v),157,label):'');
    });
    return svg(line(40,135,280,135)+ticks.join('')+r.markers.map((v,i)=>{
      const y=117-i*31;
      const label=r.fractionTicks?`${n(r.n)}/${n(r.d)}`:n(v);
      return line(x(v),135,x(v),y,'measure')+`<g data-math-drag="${i}">${dot(x(v),y,7)}</g>`+put(x(v),y-8,label);
    }).join(''));
  },
  'place-strip':(r,n)=>{
    const items=['الملايين','مئات الألوف','عشرات الألوف'];
    return svg(items.map((label,i)=>{
      const x=12+100*i;
      return box(x,50,96,57,r.place===6-i?'highlight':'q-lab-empty')+
        put(x+48,84,r.place===6-i?n(r.digit):'')+put(x+48,126,label);
    }).join('')+put(160,158,n(r.value)));
  },
  factor:(r,n)=>svg(seq(r.rows*r.columns).map(i=>
    box(82+(i%r.columns)*17,12+Math.floor(i/r.columns)*8,15,7,i<r.total?'filled':'q-lab-empty')
  ).join('')+put(160,179,`عدد الأعمدة ${n(r.columns)}`)),
  'part-operation':(r,n)=>{
    const cols=r.d===100?10:r.d, rows=r.d/cols, w=rows>1?14:26,h=rows>1?12:46;
    const left=160-cols*w/2, dark=r.operator==='−';
    return svg(seq(r.d).map(i=>{
      const cls=i<r.n?(dark||i<r.split?'filled':'q-lab-added'):dark&&i<r.split?'q-lab-removed':'q-lab-empty';
      return box(left+(i%cols)*w,29+Math.floor(i/cols)*h,w,h,cls);
    }).join('')+put(160,172,dark?'الجزء المشطوب مطروح':'اللون الثاني يبين الجزء المضاف'));
  },
  'power-tiles':(r,n)=>svg(seq(r.power).map(i=>box(48+i*46,54,39,52,'q-lab-unit')+
    put(67+i*46,86,n(r.base))+(i+1<r.power?put(90+i*46,86,'×'):'')).join('')+put(160,137,n(r.value))),
  'power-ten':(r,n)=>svg(box(48,49,67,45,'q-lab-unit')+put(81,77,n(r.coefficient))+put(128,77,'×')+
    box(143,49,83,45,'q-lab-unit')+put(183,77,`١٠ أس ${n(r.power)}`)+put(160,143,n(r.value))),
  heat:(r,n)=>{
    const hotA=r.a>r.b, equal=r.a===r.b;
    const arrow=equal?'=':hotA?'→':'←';
    return svg(box(35,58,95,57,equal?'q-lab-unit':hotA?'q-lab-acid':'q-lab-base')+
      box(190,58,95,57,equal?'q-lab-unit':hotA?'q-lab-base':'q-lab-acid')+
      put(82,43,'أ')+put(237,43,'ب')+put(82,92,`${n(r.a)} °س`)+put(237,92,`${n(r.b)} °س`)+
      put(160,90,arrow)+put(160,154,equal?'لا انتقال صافٍ':'اتجاه انتقال الطاقة الحرارية'));
  },
  compare:(r,n)=>svg([r.left,r.right].map((value,row)=>
    [...String(value)].map((digit,i)=>box(62+50*i,25+row*72,45,48,i===r.changed?'highlight':'q-lab-empty')+
      put(84+50*i,54+row*72,n(Number(digit)))).join('')
  ).join('')+put(160,87,{'<':'&lt;','>':'&gt;','=':'='}[r.compare])),
  dots:(r,n)=>svg(put(160,34,'عدد الكتب المقروءة')+line(35,146,286,146)+r.counts.map((v,i)=>{
    const x=52+i*43;
    return seq(v).map(j=>{
      const y=132-j*18;
      return `<path d="M${x-4} ${y-4}l8 8m0-8l-8 8" class="trace"/>`;
    }).join('')+put(x,166,n(i+1))+
      `<rect data-dot-value="${i+1}" x="${x-19}" y="43" width="38" height="133" class="q-direct-hit"/>`;
  }).join('')),
  groups:(r,n)=>svg(r.groups.map((quantity,i)=>{
    const x=10+i*(300/r.groups.length), yy=29;
    return box(x,yy,280/r.groups.length,113,'q-lab-empty')+
      seq(quantity).map(j=>dot(x+10+(j%3)*10,yy+12+Math.floor(j/3)*14,3.5)).join('')+
      put(x+140/r.groups.length,157,i===r.groups.length-1?'الباقي':n(i+1));
  }).join('')),
  border:(r,n)=>{
    const unit=16, w=r.length*unit,h=r.width*unit;
    return svg(grid(r.length,r.width,unit)+box(160-w/2,88-h/2,w,h,'q-lab-perimeter')+
      put(160,79-h/2,n(r.length))+put(173+w/2,93,n(r.width)));
  },
  fractions:(r,n)=>svg(r.parts.map(({n:count,d},row)=>{
    const columns=d===100?10:d,lines=d===100?10:1,w=224/columns,h=d===100?8:27,y=row===0?25:75;
    return seq(d).map(i=>{
      const col=d===100?Math.floor(i/10):i,row=d===100?i%10:0;
      return box(48+col*w,y+row*h,w,h,i<count?'filled':'q-lab-empty');
    }).join('')+
      put(160,y+lines*h+16,`${n(count)} من ${n(d)}`);
  }).join('')),
  grids:r=>svg(grid(r.columns,r.rows,Math.min(25,143/r.rows))),
  triangle:(r,n)=>{
    const s=10,x=55,y=148,u=x+r.a*s,v=y-r.b*s;
    return svg(`<path class="q-lab-unit" d="M${x} ${y} H${u} V${v} Z"/>`+put(x+r.a*s/2,166,n(r.a))+
      put(u+13,y-r.b*s/2,n(r.b))+put(x+r.a*s/2-10,y-r.b*s/2-8,n(r.c))+
      `<path d="M${u-7} ${y} v-7 h7" class="axis"/>`);
  },
  bars:(r,n)=>{
    const step=250/r.values.length,scale=98/r.max;
    return svg(line(37,151,283,151)+r.values.map((v,i)=>{
      const x=43+i*step,w=step*.68,y=151-v*scale;
      return box(x,y,w,v*scale,'filled')+put(x+w/2,y-6,n(v))+put(x+w/2,170,typeof r.labels[i]==='number'?n(r.labels[i]):r.labels[i]);
    }).join(''));
  },
  circle:(r,n)=>{
    const radius=r.radius*6;
    return svg(`<circle cx="160" cy="86" r="${radius}" class="q-lab-unit"/>`+line(160,86,160+radius,86)+dot(160,86,2)+
      put(160,172,`نصف القطر ${n(r.radius)} سم`));
  },
  ph:(r,n)=>svg('<path d="M58 27h45l-2 43q-20 10-41 0Z" class="q-lab-glass"/>'+
    '<path d="M62 49h37l-1 19q-17 7-35 0Z" class="q-lab-glass-fill"/>'+
    '<rect x="83" y="21" width="8" height="45" rx="2" class="q-lab-unit"/>'+
    box(83,53,8,13,r.ph<7?'q-lab-acid':r.ph===7?'q-lab-neutral':'q-lab-base')+
    put(179,54,'لون المؤشر في النموذج')+line(36,115,284,115)+seq(13).map(i=>{
    const x=38+20*i;
    return box(x-8,95,16,16,i<6?'q-lab-acid':i===6?'q-lab-neutral':'q-lab-base')+
      line(x,115,x,121)+put(x,135,n(i+1));
  }).join('')+`<g data-direct-axis="0:x:18:20"><rect x="29" y="77" width="259" height="65" class="q-direct-hit"/>
     <circle cx="${38+20*(r.ph-1)}" cy="87" r="5" class="filled"/></g>`+put(160,158,'نموذج تصنيف عند ٢٥ °س')),
  pressure:(r,n)=>{
    const w=r.area*21,x=160-w/2;
    const y=88-r.force*1.25;
    return svg(box(x,93,w,43,'q-lab-unit')+line(38,137,282,137)+
      `<g data-direct-axis="0:y:88:-1.25"><rect x="147" y="37" width="26" height="54" class="q-direct-hit"/>
        <path d="M160 ${y} V89 m-7 -9 7 9 7 -9" class="trace"/></g>`+
      put(160,25,`${n(r.force)} نيوتن`)+put(160,163,`${n(r.area)} سم² · سطح التلامس`));
  }
};
export function expansionVisual(r,view,n) {
  if(r.kind==='prism') return prismDiagram(r,view,n);
  if(r.kind==='chain') return `<div class="q-lab-system"><div>انتقال الطاقة من الغذاء إلى آكله</div>
    <div class="q-lab-chain">${r.names.map((name,i)=>`${i?'<span aria-hidden="true">←</span>':''}
      <button type="button" class="btn secondary" data-lab-control="0" data-value="${i}" aria-pressed="${r.index===i}">${name}</button>`).join('')}</div></div>`;
  if(r.kind==='blood') return `<div class="q-lab-system"><div>مسار الدم المبسّط · انتقال بين الرئتين والجسم</div>
    <ol class="q-lab-blood">${r.names.map((name,i)=>`<li><button type="button" class="btn secondary" data-lab-control="0"
      data-value="${i}" aria-pressed="${r.index===i}">${n(i+1)}. ${name}</button></li>`).join('')}</ol>
    <div>بعد الأذين الأيمن يعود المسار إلى البطين الأيمن.</div></div>`;
  if(r.kind==='ecosystem') {
    const photo=new URL('./science-photos/marsh.webp',import.meta.url).href;
    return `<div class="q-lab-system q-lab-marsh">
      <img src="${photo}" width="600" height="300" alt="نباتات مائية وماء في مستنقع تحت ضوء النهار">
      <div class="q-lab-chain">${r.names.map((name,i)=>`<button type="button" class="btn secondary"
         data-lab-control="0" data-value="${i}" aria-pressed="${r.index===i}">${name}</button>`).join('')}</div>
      <small dir="ltr">Kaira Liggett · USGS</small>
    </div>`;
  }

  if(r.kind==='wetland-water') {
    const photo=new URL('./science-photos/marsh.webp',import.meta.url).href;
    return `<div class="q-lab-earth-model">${builders[r.kind](r,n)}
      <figure><img src="${photo}" alt="صورة مرجعية لنباتات وماء في مستنقع" width="80" height="80">
      <figcaption>صورة مرجعية للمستنقع · Kaira Liggett / USGS</figcaption></figure></div>`;
  }
  if(r.kind==='body-systems') return `<div class="q-lab-system">
    <strong>${r.system}</strong><ol class="q-lab-blood">${r.steps.map((part,i)=>`<li><button type="button" class="btn secondary"
      data-lab-control="1" data-value="${i+1}" aria-pressed="${i===r.index}">${part}</button></li>`).join('')}</ol></div>`;
  if(r.kind==='life-stages') return `<div class="q-lab-system">
    <ol class="q-lab-blood">${r.stages.map((part,i)=>`<li><button type="button" class="btn secondary"
      data-lab-control="0" data-value="${i}" aria-pressed="${i===r.index}">${part}</button></li>`).join('')}</ol></div>`;
  if(r.kind==='endocrine-signal') {
    const effect=['يستمر التنظيم','يساعد على خفض سكر الدم في النموذج','يساعد على رفع سكر الدم في النموذج'][r.index];
    return `<div class="q-lab-system"><div class="q-lab-chain"><span>حالة سكر الدم</span><span aria-hidden="true">←</span>
      <strong>البنكرياس</strong><span aria-hidden="true">←</span><strong>${r.signal}</strong></div><p>${effect}</p></div>`;
  }
  if(r.kind==='nutrient-role') return `<div class="q-lab-system"><div class="q-lab-chain"><strong>${r.values[0]}</strong>
    <span aria-hidden="true">←</span><span>${r.values[1]}</span></div><p>أمثلة غذائية تشمل ${r.values[2]}.</p></div>`;
  if(r.kind==='kingdom-evidence'||r.kind==='animal-groups')return organismScene(r.kind,r.index);
  if(r.kind==='habitat-adaptation'||(r.kind==='fossil-imprint'&&r.phase===2)){
    const [file,label,credit,source]=r.kind==='habitat-adaptation'
      ?['turtle.webp','سلحفاة خضراء في الماء','Profmauri · CC BY-SA 3.0 · صورة مصغرة؛ تعديل ألوان Togabi','https://commons.wikimedia.org/wiki/File:Green_turtle_swimming.JPG']
      :['fossil.webp','طبعة حفرية لحيوان ثلاثي الفصوص','Dario Crespi / CC BY-SA 4.0 · صورة مصغرة','https://commons.wikimedia.org/wiki/File:Trilobite_fossil.JPG'];
    const photo=new URL(`./science-photos/${file}`,import.meta.url).href;
    const structure=r.kind==='habitat-adaptation'?svg(
      '<path data-part="0" d="M148 47q-55-1-80 43-6 10 9 10l63-28zm24 0q55-1 80 43 6 10-9 10l-63-28z" class="'+(r.index===0?'q-lab-added':'q-lab-unit')+'"/>'+
      '<path data-part="1" d="M140 100q-25 7-31 37 14 7 43-22zm40 0q25 7 31 37-14 7-43-22z" class="'+(r.index===1?'q-lab-added':'q-lab-unit')+'"/>'+
      '<ellipse data-part="2" cx="160" cy="76" rx="36" ry="43" class="'+(r.index===2?'q-lab-added':'q-lab-unit')+'"/>'+
      `<ellipse data-part="3" cx="160" cy="22" rx="12" ry="16" class="${r.index===3?'q-lab-added':'q-lab-unit'}"/>`+
      put(160,166,r.part)):'';
    return `<figure class="q-lab-animal"><img src="${photo}" alt="${label}" width="600" height="400">
      ${structure}
      <figcaption><details data-visual-details><summary>مصدر الصورة وحقوقها</summary><a href="${source}" target="_blank" rel="noopener noreferrer">${credit}</a></details></figcaption></figure>`;
  }
  if(r.kind==='earth-rotation') {
    const photo=new URL('./planet-photos/earth.webp',import.meta.url).href;
    return `<div class="q-lab-earth-model">${builders[r.kind](r,n)}
      <figure><img src="${photo}" alt="صورة الأرض من الفضاء، وتظهر المحيطات والسحب" width="80" height="80">
        <figcaption>صورة الأرض · NASA</figcaption>
      </figure></div>`;
  }
  if(r.kind==='plant')return plantScene(r);
  return builders[r.kind](r,n);
}

(() => {
  const ink='#254b50',teal='#66b1a8',gold='#e7ba64',blue='#87b6d5',paper='#fff4d8',rose='#df9aa4';
  const path=(d,fill='none',attrs='')=>'<path d="'+d+'" fill="'+fill+'" '+attrs+'/>';
  const box=(x,y,w,h,fill=paper)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.5" fill="'+fill+'"/>';
  const circle=(x,y,r,fill=paper)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  const oval=(x,y,rx,ry,fill=paper)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
  const line=(a,b,c,d,attrs)=>path('M'+a+' '+b+'L'+c+' '+d,'none',attrs);
  const label=(x,y,value,size=19)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+ink+'" stroke="none" text-anchor="middle" direction="ltr" unicode-bidi="isolate">'+value+'</text>';
  const group=(body,transform)=>'<g transform="'+transform+'">'+body+'</g>';
  const arrow=(a,b,c,d)=>{const angle=Math.atan2(d-b,c-a),l=6;
    return line(a,b,c,d)+path('M'+(c-l*Math.cos(angle-.62))+' '+(d-l*Math.sin(angle-.62))+'L'+c+' '+d+'L'+(c-l*Math.cos(angle+.62))+' '+(d-l*Math.sin(angle+.62)));};
  const axes=()=>path('M15 13V65H69');
  const ticks=()=>[19,30,41,52,63].map(x=>line(x,48,x,55)).join('');
  const numberLine=(a,b,x=41)=>arrow(13,51,69,51)+ticks()+circle(x,51,4,rose)+label(20,68,a,13)+label(63,68,b,13);
  const table=(first='',last='',marks=false)=>box(17,19,46,43)+box(18,20,44,13,blue)+line(41,19,41,62)+path('M18 34H62M18 48H62')+
    (marks?path('M24 40H32M47 40H55M24 55H32M47 55H55'):label(29,57,first,14)+label(52,57,last,14));
  const strip=(n,k,x=13,y=33,w=54,h=17)=>Array.from({length:n},(_,i)=>box(x+i*w/n,y,w/n,h,i<k?gold:paper)).join('');
  const fraction=(x,y,a,b,size=16)=>label(x,y,a,size)+line(x-8,y+4,x+8,y+4)+label(x,y+19,b,size);
  const fracOp=(op)=>fraction(22,31,'١','٤')+label(40,44,op)+fraction(58,31,'٢','٤');
  const column=(op,a,b)=>box(18,12,44,56)+label(45,33,a,20)+label(45,54,b,20)+label(26,54,op,17)+line(25,59,55,59);
  const dataLine=(values)=>axes()+values.map(([x,y],i)=>i?line(...values[i-1],x,y):'').join('')+values.map(([x,y])=>circle(x,y,3,teal)).join('');
  const histogram=()=>axes()+[[17,44,15,21],[32,27,15,38],[47,36,15,29]].map(args=>box(...args,teal)).join('');
  const bars=()=>axes()+box(22,41,8,24,teal)+box(36,31,8,34,gold)+box(50,23,8,42,blue);
  const tri='M18 60L38 24L63 60Z';
  const shapeA='M14 59L28 22L37 59Z';
  const cuboid=(x,y,w,h,d=9)=>box(x,y,w,h,teal)+path('M'+x+' '+y+'l'+d+' '+(-d)+'h'+w+'l'+(-d)+' '+d+'Z',paper)+path('M'+(x+w)+' '+y+'l'+d+' '+(-d)+'v'+h+'l'+(-d)+' '+d+'Z',blue);
  const cylinder=(x,y,w,h)=>path('M'+(x-w)+' '+y+'v'+h+'a'+w+' 5 0 0 0 '+(2*w)+' 0v'+(-h)+'Z',blue)+oval(x,y,w,5,paper);
  const sphere=(x,y,r)=>circle(x,y,r,blue)+oval(x,y,r,r*.36,'none')+line(x,y,x+r,y)+circle(x,y,2,rose);
  const pyramid=(x,y)=>path('M'+x+' '+y+'l-14 40 27 3 3-12Z',gold)+path('M'+x+' '+y+'l16 31-3 12Z',teal);
  const cone=(x,y)=>path('M'+x+' '+y+'l-13 33q13 10 26 0Z',blue)+oval(x,y+33,13,4,'none');
  const crossing=()=>path('M17 21L65 60M14 56L64 20')+path('M29 30Q39 44 51 28','none');
  const bracket=(x,y,h)=>path('M'+(x+4)+' '+y+'h-4v'+h+'h4');
  const plate=(word,sz=24)=>box(14,24,52,31)+label(40,46,word,sz);
  const decimalGrid=()=>strip(10,6,12,24,56,14)+strip(10,8,12,43,56,14);
  const flask=(x,y,fill=blue)=>path('M'+(x-6)+' '+y+'h12m-10 0v10l-9 19q-1 5 4 5h18q5 0 4-5l-9-19v-10','none')+
    path('M'+(x-8)+' '+(y+24)+'q8 2 16 0l3 6h-22Z',fill);
  const waterDrop=(x,y,s=1,fill=blue)=>group(path('M0 -12Q-5 -4-7 0C-11 11 11 11 7 0Q5 -4 0 -12Z',fill),'translate('+x+' '+y+') scale('+s+')');
  const wavePath=()=>path('M11 43C18 14 25 14 32 43S46 72 53 43S67 14 74 43');
  const lungs=path('M35 33Q27 24 19 39L14 54Q14 63 27 63L35 57ZM45 33Q53 24 61 39L66 54Q66 63 53 63L45 57Z',rose)+path('M40 18V40L24 49M40 40L56 49');
  const plant=path('M38 66V36M38 48Q21 44 20 30Q37 30 38 48ZM38 55Q41 35 57 35Q55 53 38 55Z',teal);
  const planet=(x,y,r=12)=>circle(x,y,r,blue)+path('M'+(x-r*.8)+' '+(y-r*.3)+'q6 -5 9 0t7 -3','none');
  const star=(x,y,r,fill=gold)=>path('M'+x+' '+(y-r)+'l'+(r*.25)+' '+(r*.75)+' '+(r*.75)+' '+(r*.25)+' '+(-r*.75)+' '+(r*.25)+' '+(-r*.25)+' '+(r*.75)+' '+(-r*.25)+' '+(-r*.75)+' '+(-r*.75)+' '+(-r*.25)+' '+(r*.75)+' '+(-r*.25)+'Z',fill);
  const motionCart=(x,y)=>box(x,y,23,12,teal)+circle(x+5,y+15,3,blue)+circle(x+18,y+15,3,blue);
  const bolt=(x,y)=>group(path('M3 -14L-9 2H-1L-4 13L10 -4H2Z',gold),'translate('+x+' '+y+')');
  const dots=(coords,fill=gold)=>coords.map(([x,y])=>circle(x,y,3.4,fill)).join('');
  const matrix=(nx,ny,x=16,y=24)=>Array.from({length:nx*ny},(_,i)=>box(x+i%nx*11,y+Math.floor(i/nx)*11,11,11,i%2?teal:blue)).join('');
  const art={
    checklist:box(22,16,35,49)+path('M27 28l3 3 5-6M38 29h12M27 41l3 3 5-6M38 42h12M27 54l3 3 5-6M38 55h12'),
    'compare-number':box(12,26,24,23,teal)+box(49,26,20,23,gold)+label(24,43,'١٢',13)+label(59,43,'٨',15)+path('M38 34l8 5-8 5'),
    'estimate-sum':label(40,31,'≈',27)+group(column('+','٢٨','٣٧'),'translate(10 22) scale(.74)'),
    'column-add':column('+','٢٨','٣٧'),'column-subtract':column('−','٥٠','٢٦'),
    'tally-data':table()+path('M24 37v8M28 37v8M32 37v8M36 37v8M22 45l16-9M47 51v8M52 51v8'),
    'center-data':numberLine('٢','٨')+line(42,26,42,45)+circle(42,29,5,teal),
    'line-data':dataLine([[20,47],[35,36],[48,49],[62,22]]),
    'outcome-table':table('','',true)+circle(57,17,9,gold)+line(55,21,60,13),
    'probability-bag':path('M25 23Q36 17 54 23L48 35Q64 41 58 62H19Q15 44 32 35Z',paper)+line(30,35,49,35)+dots([[30,48],[39,54],[49,47]],teal),
    'algebra-expression':plate('٣س + ٢',18),'algebra-add':plate('س + ٤',19),'algebra-multiply':plate('٣ × س',19),
    'tape-model':strip(4,2,12,32,56,18)+path('M13 59v4h54v-4')+label(40,27,'؟',20),
    'function-table':table('٢','٤')+arrow(24,14,52,14),
    'factor-array':matrix(4,3,17,24),
    'decimal-shift':label(33,33,'٤٢',21)+arrow(42,38,56,44)+label(47,62,'٤٢٠',21),
    'estimate-product':label(40,32,'≈',25)+label(40,58,'٣٠ × ٤',21),
    'division-remainder':dots([[22,36],[29,36],[22,47],[29,47],[47,36],[54,36],[47,47],[54,47],[40,62]],teal)+path('M15 28H36V54H15ZM41 28H62V54H41Z'),
    'decimal-division':label(40,32,'٤٠٠',22)+label(40,58,'÷ ١٠',23),
    'estimate-division':label(40,33,'≈',25)+label(40,59,'٦٠ ÷ ٣',21),
    'long-division':path('M26 60Q34 49 34 35H67')+label(52,30,'٢٤',20)+label(50,57,'٧٢',21)+label(22,57,'٣',21),
    'solid-collection':cuboid(11,35,20,19,7)+cylinder(53,28,10,23)+circle(55,62,9,rose),
    triangle:path(tri,teal)+line(38,24,38,60,'stroke-dasharray="4 3"'),
    quadrilateral:path('M26 26H53L64 58H14Z',blue)+dots([[26,26],[53,26],[64,58],[14,58]]),
    'line-ray':arrow(18,23,64,23)+arrow(64,23,18,23)+line(20,40,60,40)+dots([[20,40],[60,40],[20,57]],teal)+arrow(20,57,64,57),
    'ordered-pairs':box(16,20,47,39)+[29,40,51].map((y,i)=>circle(26,y,3,[blue,gold,teal][i])+line(36,y,52,y)).join(''),
    'coordinate-grid':axes()+path('M25 15V64M37 15V64M49 15V64M61 15V64M16 28H66M16 40H66M16 52H66','none','opacity=".45"')+circle(49,40,5,rose),
    transformations:path(shapeA,blue)+path('M44 57L62 26L68 56Z',gold)+arrow(30,19,55,17),
    congruence:path('M15 54L28 28L40 54Z',teal)+path('M43 54L56 28L68 54Z',teal)+path('M22 42l5 3M50 42l5 3'),
    reflection:path('M15 59L28 24L33 59Z',blue)+path('M65 59L52 24L47 59Z',gold)+line(40,15,40,68,'stroke-dasharray="4 4"'),
    perpendicular:path('M12 55H69M42 18V64M42 46H51V55'),
    parallel:path('M13 31H67M13 53H67M38 26l6 5-6 5M38 48l6 5-6 5'),
    'square-construction':box(21,21,36,36,teal)+path('M21 48h9v9M57 21L66 15'),
    'rectangle-construction':box(15,25,48,28,blue)+path('M15 44h9v9M63 25L69 18'),
    perimeter:box(16,24,48,30,'none')+dots([[16,24],[64,24],[16,54],[64,54]],gold)+arrow(25,61,51,61),
    'cylinder-measure':cylinder(38,23,12,34)+path('M38 33h10M42 40h6M38 47h10M42 54h6'),
    'logic-filter':path('M15 19H64L47 40V59L31 65V40Z',blue)+path('M32 28l5 4 9-8'),
    'mass-scale':box(21,47,38,15,blue)+box(26,33,28,12,teal)+circle(40,25,9,gold)+line(35,54,45,54),
    cuboid:cuboid(15,30,42,27,10),
    'clock-face':circle(40,41,25)+path('M40 23v18l14 7')+dots([[40,60],[20,41],[60,41]],teal),
    'fraction-strip':strip(4,1),
    'fraction-groups':matrix(4,2,18,30)+path('M17 25H40V57H17Z','none','stroke-width="4"'),
    'fraction-line':numberLine('٠','١')+fraction(41,22,'١','٢',12),
    'fraction-equivalence':strip(2,1,15,22,50,14)+strip(4,2,15,45,50,14),
    'fraction-compare':fraction(21,28,'٣','٤')+path('M33 31l13 6-13 6')+fraction(58,28,'١','٤'),
    'fraction-add':fracOp('+'),'fraction-subtract':fracOp('−'),'fraction-multiply':fracOp('×'),'fraction-divide':fracOp('÷'),
    'mixed-fraction':label(25,51,'١',33)+fraction(48,34,'٢','٣'),
    'mixed-decimal':strip(10,3,13,19,54,19)+label(40,62,'١٫٣',25),
    'decimal-grid':decimalGrid(),
    'decimal-line':numberLine('٠','١')+label(41,31,'٠٫٥',19),
    'decimal-compare':label(22,46,'٠٫٧',20)+path('M35 32l12 7-12 7')+label(61,46,'٠٫٥',20),
    'fraction-decimal':fraction(22,30,'١','٢')+label(39,45,'=',17)+label(57,46,'٠٫٥',19),
    'decimal-add':column('+','٠٫٤','٠٫٢'),'decimal-subtract':column('−','٠٫٧','٠٫٢'),
    'set-builder':path('M24 21q-8 0-8 8v6l-4 6 4 6v5q0 7 8 7M56 21q8 0 8 8v6l4 6-4 6v5q0 7-8 7')+dots([[30,34],[41,47],[50,34]],teal),
    subset:circle(40,41,24,blue)+circle(33,38,12,gold)+dots([[29,41],[36,34],[50,45]],teal),
    'set-difference':circle(32,41,19,gold)+circle(49,41,19,'none')+path('M40 24A19 19 0 0 0 40 58A19 19 0 0 0 40 24Z',paper),
    powers:label(34,58,'٣',44)+label(53,31,'٤',23),
    'scientific-notation':label(35,52,'٤ × ١٠',23)+label(65,30,'٣',16),
    'square-root':path('M14 42l7-3 7 17L38 21H66','none','stroke-width="3"')+label(52,47,'٩',29),
    'reverse-plan':box(17,46,19,14,blue)+box(46,20,19,14,gold)+arrow(52,42,28,43),
    'number-sets':circle(40,40,26,blue)+circle(41,40,17,teal)+circle(43,42,8,gold),
    'coordinate-distance':axes()+path('M22 55H58V26','none','stroke-dasharray="3 3"')+line(22,55,58,26)+dots([[22,55],[58,26]],rose),
    'ratio-table':table('٢','٤')+label(39,16,'×٢',10),
    dilation:path('M13 58L25 38L31 58Z',gold)+path('M32 58L49 23L66 58Z',teal)+arrow(25,29,43,19),
    'percent-equivalence':fraction(16,29,'١','٢',13)+label(40,45,'٠٫٥',16)+label(62,45,'٥٠٪',16),
    'percent-change':arrow(19,54,57,22)+label(51,58,'٪',27),
    'angle-crossing':crossing(),
    'polygon-angles':path('M17 36L35 19L58 26L65 51L42 63L17 53Z',blue)+path('M17 36L58 26M17 36L65 51M17 36L42 63'),
    translation:path('M13 58L26 30L36 58Z',blue)+group(path('M13 58L26 30L36 58Z',gold),'translate(30 -8)')+arrow(28,66,55,58),
    'circle-measure':circle(40,40,25,'none')+line(40,40,62,28)+circle(40,40,4,teal),
    'kite-area':path('M40 15L60 34L40 65L20 34Z',blue)+path('M40 15V65M20 34H60'),
    'composite-area':path('M17 20H63V38H43V60H17Z',teal)+path('M17 38H43','none','stroke-dasharray="4 2"'),
    'prism-cylinder':cuboid(11,34,21,22,7)+cylinder(56,27,11,29),
    'pyramid-cone':pyramid(26,18)+cone(56,25),
    'prism-net':box(13,32,14,15,blue)+box(27,32,13,15,teal)+box(40,32,14,15,blue)+box(54,32,13,15,teal)+box(27,18,13,14,gold)+box(27,47,13,14,gold),
    'pyramid-net':box(31,31,18,18,teal)+path('M31 31L40 13L49 31ZM49 31L67 40L49 49ZM49 49L40 67L31 49ZM31 49L13 40L31 31Z',gold),
    'sphere-measure':sphere(40,40,24),
    inequality:arrow(12,50,67,50)+ticks()+line(19,50,40,50,'stroke-width="5" stroke="#2c806d"')+circle(40,50,4,paper)+label(40,33,'س &lt; ٣',16),
    sequence:box(11,28,16,25,blue)+box(32,28,16,25,teal)+box(53,28,16,25,gold)+label(19,45,'٢',16)+label(40,45,'٤',16)+label(61,45,'٦',16),
    'function-map':oval(22,42,11,23,blue)+oval(61,42,11,23,teal)+arrow(25,29,58,35)+arrow(25,50,58,47),
    slope:axes()+path('M23 57L63 25M23 57H63V25','none')+dots([[23,57],[63,25]],gold),
    'direct-variation':axes()+line(15,65,63,28)+dots([[15,65],[37,48],[60,30]],teal),
    'slope-intercept':axes()+line(15,44,64,22)+dots([[15,44],[52,27]],rose),
    'equation-system':axes()+path('M17 54L63 24M17 22L63 57')+circle(39,40,5,gold),
    'scatter-data':axes()+dots([[21,57],[25,49],[36,51],[41,39],[48,49],[54,28],[62,35]],teal),
    'monomial-multiply':label(18,52,'س',20)+label(40,51,'×',20)+label(60,52,'س',20)+label(12,31,'٢',14)+label(53,31,'٣',14),'monomial-divide':label(18,52,'س',20)+label(40,51,'÷',20)+label(60,52,'س',20)+label(12,31,'٣',14)+label(53,31,'٢',14),
    histogram:histogram(),
    'pie-chart':circle(40,40,24,blue)+path('M40 40V16A24 24 0 0 1 64 40Z',gold)+path('M40 40L28 61A24 24 0 0 1 16 40H40Z',teal),
    'box-plot':line(13,41,68,41)+box(25,29,31,24,teal)+path('M13 34v14M41 29v24M68 34v14'),
    'stem-and-leaf':box(13,20,55,40)+line(30,23,30,58)+label(22,37,'١',14)+label(22,53,'٢',14)+label(49,37,'٢ ٥ ٧',13)+label(49,53,'٠ ٤ ٩',13),
    'chart-choice':group(bars(),'translate(1 14) scale(.55)')+group(dataLine([[20,55],[35,38],[55,25]]),'translate(39 14) scale(.49)'),
    'outcome-tree':path('M15 40L36 28 62 20M36 28l26 8M15 40l21 13 26-6M36 53l26 10')+dots([[15,40],[36,28],[36,53],[62,20],[62,36],[62,47],[62,63]],teal),
    'survey-sample':dots([[15,24],[26,24],[37,24],[15,36],[26,36],[37,36],[15,48],[26,48],[37,48]],blue)+path('M44 22l10 10v14l-10 10')+dots([[60,30],[60,42],[60,54]],gold),
    'balance-scale':path('M40 24v39M24 65h32M15 31h50M22 32l-8 17h16ZM56 32l-8 17h16Z',gold)+circle(40,23,4,teal),
    'cube-units':cuboid(17,31,35,30,12)+path('M28 31v30M40 31v30M17 41h35M17 51h35M28 31l12-12M40 31l12-12'),
    'prism-layers':cuboid(18,29,37,8,8)+cuboid(18,48,37,8,8)+path('M31 29l8-8M42 29l8-8M31 48l8-8M42 48l8-8'),
    'seating-plan':matrix(4,3,17,24)+path('M16 17h45M25 59h29'),
    kingdoms:circle(19,47,8,rose)+dots([[18,46],[21,42]],gold)+group(plant,'translate(16 8) scale(.74)')+path('M47 44Q59 23 69 44Z',gold)+box(56,45,5,12,paper),
    photosynthesis:plant+circle(58,20,8,gold)+arrow(54,28,46,37),
    'marine-animals':path('M13 36Q24 23 37 35L45 26V43L37 36Q25 48 13 36Z',blue)+circle(22,35,2,ink)+path('M57 43l3 7 9 1-7 5 3 9-8-5-8 5 2-9-6-5 8-1Z',rose),
    'earth-moon-cycle':circle(18,40,11,gold)+planet(46,41)+circle(65,24,6,paper)+path('M45 22Q63 18 69 34','none','stroke-dasharray="3 3"'),
    'day-night':circle(21,41,12,gold)+path('M51 24A17 17 0 0 1 51 58Z',blue)+path('M51 24A17 17 0 0 0 51 58Z',teal)+arrow(35,62,60,65),
    'balanced-diet':circle(39,43,25)+path('M39 18V68M39 43H64')+oval(28,43,5,9,teal)+circle(52,31,5,rose)+box(47,50,10,8,gold),
    'food-chain':group(plant,'translate(1 12) scale(.45)')+arrow(20,41,34,41)+path('M38 40Q43 33 51 39L55 34V45L51 41Q43 48 38 40Z',blue)+arrow(53,41,61,41)+path('M62 42Q68 35 74 42L77 37V47L74 43Q68 50 62 42Z',rose),
    'ecosystem-change':waterDrop(53,33,.75)+path('M13 58Q23 53 35 58T67 58M15 64Q26 59 36 64T66 64')+group(plant,'translate(0 7) scale(.68)'),
    'work-energy':box(20,39,30,17,teal)+arrow(41,28,68,28)+arrow(20,62,65,62)+bolt(56,45),
    'soil-water':path('M15 41Q26 36 39 42T65 40V65H15Z',gold)+path('M15 53Q31 49 46 55T65 54')+waterDrop(40,25,.7)+arrow(40,40,40,61),
    fossil:path('M17 35Q20 22 42 22Q64 23 66 43L62 60H17Z',gold)+path('M48 47Q50 34 39 33Q28 32 27 43Q28 53 39 53Q47 50 45 43Q43 37 37 38Q32 40 33 44Q35 48 40 46'),
    solution:flask(40,19)+dots([[36,46],[44,47],[40,41]],teal),
    'acid-base':flask(21,20,rose)+flask(59,20,teal)+label(21,69,'٢',16)+label(40,62,'٧',14)+label(59,69,'١٢',16),
    lungs,
    'lungs-kidney':group(lungs,'translate(0 8) scale(.76)')+path('M57 34Q68 34 67 45Q66 55 56 53Q51 51 54 45Q59 44 57 34Z',rose),
    'lunar-cycle':circle(19,40,9,ink)+circle(40,40,9,paper)+path('M40 31A9 9 0 0 0 40 49Z',ink)+circle(61,40,9,paper)+arrow(19,60,61,60),
    'star-galaxy':oval(42,40,27,12,blue)+path('M17 43Q23 22 48 34Q61 41 48 48Q33 54 28 44Q27 37 43 37Q48 43 40 43')+star(60,19,7),
    'star-light':star(20,35,11)+arrow(32,36,57,39)+planet(63,44,9),
    'fluid-pressure':path('M18 24V64H64V24M18 37H64','none')+path('M19 38H63V63H19Z',blue)+arrow(33,45,33,58)+arrow(52,51,52,62),
    'force-pressure':box(20,45,37,13,gold)+arrow(39,18,39,40)+line(13,61,67,61),
    'sound-wave':path('M13 35H20L33 25V56L20 46H13Z',gold)+path('M43 32Q57 40 43 49M50 25Q72 40 50 57'),
    'wave-length':wavePath()+arrow(21,17,63,17)+line(22,18,22,26)+line(62,18,62,26),
    'muscle-arm':path('M20 24Q27 19 35 26L42 45 62 37Q69 39 65 46L44 59Q39 61 35 55Z',paper)+oval(31,35,7,11,rose),
    joint:path('M18 25L38 44L58 39L61 48L40 57L14 34Z',paper)+circle(39,47,7,blue)+path('M50 24Q60 25 61 34'),
    endocrine:path('M16 39Q25 28 37 36T63 38Q55 47 43 48T15 44Z',gold)+dots([[26,42],[38,40],[49,43]],rose)+arrow(43,50,54,62),
    'life-stages':circle(22,38,6,rose)+path('M22 45V60M16 51H28')+circle(51,23,7,teal)+path('M51 31V64M42 43H60')+arrow(28,67,58,67),
    'air-pressure':path('M13 61L42 22L68 61Z',blue)+arrow(18,23,18,44)+line(23,56,31,56)+line(44,36,52,36),
    'runoff-pollution':path('M14 34L35 40L52 58H70M12 62Q29 57 42 63T69 63','none')+waterDrop(42,27,.65,rose)+arrow(45,38,54,52),
    'uniform-motion':motionCart(33,30)+arrow(17,24,65,24)+line(16,59,67,59)+dots([[20,59],[33,59],[46,59],[59,59]],teal),
    'chemical-change':flask(38,25,rose)+dots([[32,23],[42,16],[50,26]],gold),
    'periodic-table':path('M14 24H22V40H51V24H65V62H14Z',blue)+path('M14 48H65M14 55H65M22 41V62M29 41V62M36 41V62M43 41V62M51 34V62M58 25V62'),
    'rock-layers':path('M13 32Q20 27 40 32T68 33V63H13Z',gold)+path('M13 43Q20 38 40 43T68 44M13 54Q20 49 40 54T68 55'),
    'soil-erosion':path('M13 35H29L57 57H69V65H13Z',gold)+path('M16 28Q30 22 47 39T69 50')+arrow(47,39,58,46)+dots([[58,58],[61,62],[65,56]],rose),
    'plate-boundary':path('M14 36H35V58H14Z',teal)+path('M45 36H67V58H45Z',blue)+arrow(34,24,17,24)+arrow(46,24,64,24),
    'kinetic-energy':circle(53,42,12,blue)+path('M17 38H36M20 46H33')+arrow(28,59,63,59),
    'potential-energy':path('M16 59H53V39H67',teal)+circle(54,28,9,blue)+arrow(28,58,28,29),
    'fuel-source':path('M14 52L23 37L38 42L45 59H15Z',blue)+path('M55 58Q44 53 50 41Q57 36 56 25Q74 40 66 54Q64 57 55 58Z',gold),
    'energy-pyramid':path('M40 15L65 63H15Z',teal)+path('M25 45H55M33 28H47'),
    'motion-speed':path('M16 55A24 24 0 0 1 64 55Z',blue)+line(40,54,55,37)+circle(40,54,3,rose),
    'rock-cycle':path('M31 19L39 13L49 19L43 28H32Z',gold)+path('M16 48L25 41L32 53L28 61H15Z',blue)+path('M53 47L61 44L67 57L61 63H51Z',teal)+arrow(51,26,59,40)+arrow(51,56,35,56)+arrow(24,39,33,28),
    'energy-transfer':bolt(19,42)+arrow(29,42,51,42)+circle(61,42,8,teal)+path('M61 28V24M61 60V56M73 42H77'),
    'resource-kinds':group(plant,'translate(2 3) scale(.72)')+path('M48 53L55 41L66 45L70 60H47Z',blue)+arrow(40,27,61,27),
    friction:motionCart(32,30)+arrow(56,23,37,23)+path('M13 61l5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6'),
  };
  function html(name) {
    if (!Object.hasOwn(art,name)) return '';
    return '<svg class="qabas-art qabas-semantic-art" data-qabas-art="'+name+'" viewBox="3 3 74 74" aria-hidden="true" focusable="false" stroke="'+ink+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'+art[name]+'</svg>';
  }
  globalThis.QabasCurriculumArt=Object.freeze({html});
})();

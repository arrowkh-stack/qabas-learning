const ink='#254b50',teal='#66b1a8',gold='#e7ba64',blue='#87b6d5',paper='#fff4d8',rose='#df9aa4';
const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}"/>`;
const line=(x,y,a,b)=>`<path d="M${x} ${y}L${a} ${b}" fill="none"/>`;
const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path=(d,fill='none')=>`<path d="${d}" fill="${fill}"/>`;
const iconArt={
  place:rect(15,22,49,42,paper)+line(31,22,31,64)+line(47,22,47,64)+rect(19,45,8,13,teal)+rect(35,35,8,23,blue)+rect(51,29,8,29,gold),
  plot:line(12,60,67,60)+[20,39,58].map(x=>line(x,57,x,64)).join('')+circle(20,49,4,blue)+circle(39,49,4,teal)+circle(39,39,4,teal)+circle(39,29,4,teal)+circle(58,49,4,gold),
  number:line(12,55,67,55)+[16,28,40,52,64].map(x=>line(x,50,x,60)).join('')+path('M40 51L32 29H48Z',gold),
  fraction:circle(39,42,24,paper)+path('M39 42V18A24 24 0 0 1 63 42Z',gold)+line(15,42,63,42)+line(39,42,39,66),
  area:rect(14,24,51,36,paper)+rect(14,24,25,18,gold)+line(14,42,65,42)+line(39,24,39,60)+line(52,24,52,60)+line(26,24,26,60),
  perimeter:rect(15,25,49,35,paper)+path('M15 29V25H64V60H15V29', 'none')+circle(15,25,4,gold)+circle(64,25,4,gold)+circle(15,60,4,teal)+circle(64,60,4,teal),
  solid:path('M16 32L40 18L65 32L40 47Z',paper)+path('M16 32V56L40 70V47Z',teal)+path('M65 32V56L40 70V47Z',blue)+line(16,44,40,58)+line(40,58,65,44)+line(28,39,28,63)+line(53,39,53,63),
  angle:line(18,58,63,58)+line(18,58,54,21)+path('M37 58A19 19 0 0 0 31 44',gold)+circle(18,58,3,teal),
  triangle:path('M14 61L34 20L67 61Z',teal)+line(34,20,34,61)+circle(34,20,4,gold),
  circle:circle(39,42,24,paper)+line(39,42,61,49)+circle(39,42,4,blue),
  graph:path('M15 15V64H66')+path('M18 57L32 48L45 36L61 22')+circle(45,36,5,teal)+circle(32,48,4,gold),
  bars:line(12,64,67,64)+rect(17,41,11,22,teal)+rect(34,25,11,38,gold)+rect(51,34,11,29,blue),
  clock:circle(39,41,24,paper)+line(39,41,39,26)+line(39,41,53,49)+circle(39,41,3,gold),
  ruler:rect(13,34,54,17,gold)+[20,30,40,50,60].map((x,i)=>line(x,34,x,i%2?41:45)).join(''),
  scale:rect(20,48,40,15,teal)+rect(30,30,20,18,gold)+path('M33 54H47'),
  vial:path('M25 18H54M28 18V56Q28 65 39 66Q51 66 51 56V18')+path('M29 42Q39 48 50 42V55Q50 64 39 64Q29 64 29 55Z',blue)+line(43,32,51,32)+line(43,38,51,38)+line(43,51,51,51),
  thermometer:path('M34 23A6 6 0 0 1 46 23V49A13 13 0 1 1 34 49Z',paper)+path('M40 32V53')+circle(40,59,6,rose)+line(49,28,55,28)+line(49,39,55,39),
  planets:circle(23,41,11,gold)+path('M15 22Q44 13 68 40Q46 62 15 61')+circle(50,27,5,blue)+circle(62,48,7,teal),
  cell:circle(40,42,23,teal)+circle(41,41,8,rose)+circle(29,31,4,paper)+circle(51,52,4,gold)+circle(28,49,3,blue),
  plant:path('M37 61V33M38 46Q22 44 20 24Q40 24 38 46Z',teal)+path('M38 52Q39 33 60 32Q58 51 38 52Z',teal)+path('M22 64H57'),
  turtle:path('M31 32Q17 20 13 29L28 47L14 58Q19 66 32 55M47 32Q60 20 66 29L49 47L64 58Q58 66 46 55',teal)+circle(40,24,8,teal)+path('M24 44Q24 27 40 29Q56 29 56 44Q56 63 40 65Q24 61 24 44Z',gold)+path('M33 38L45 37L50 48L42 57L31 50Z'),
  lungs:path('M36 33Q28 27 21 37L16 54Q16 63 28 63L36 59ZM43 33Q51 27 58 37L63 54Q63 63 51 63L43 59Z',rose)+path('M40 18V36L29 44M40 36L51 44'),
  organs:path('M37 21V38Q16 51 28 61Q43 69 55 52Q63 38 48 32L45 16H37Z',rose)+path('M39 43Q48 44 43 51'),
  flow:path('M40 61C18 49 16 37 22 29Q32 23 40 33Q48 23 58 29C64 37 62 49 40 61Z',rose)+path('M17 44H30L35 35L41 50L47 40H64'),
  wave:line(14,43,65,43)+path('M13 43Q20 15 33 43T52 43T70 43'),
  optic:path('M40 16Q26 41 40 66Q54 41 40 16Z',blue)+path('M13 28H37L64 43L37 56H13'),
  motion:rect(28,36,30,18,teal)+circle(35,56,4,blue)+circle(51,56,4,blue)+path('M14 31H21M12 42H21M56 22H68L64 18M68 22L64 26'),
  pressure:rect(22,48,36,11,gold)+path('M40 19V42L34 36M40 42L46 36M14 63H65'),
  layers:path('M14 47Q24 42 40 48T65 48V63H14Z',gold)+path('M14 52Q27 46 44 55T65 55')+path('M24 22Q34 31 24 39Q14 31 24 22Z',blue),
  life:path('M25 53Q24 31 44 29Q57 29 63 41Q56 55 44 59Q32 61 25 53Z',gold)+circle(48,41,4,paper)+circle(26,34,7,teal),
  food:path('M17 56Q16 30 35 29Q50 27 54 39Q61 57 40 62Q28 67 17 56Z',rose)+path('M34 28Q33 18 47 18Q48 27 34 28Z',teal)+circle(60,35,6,gold),
  chance:rect(18,21,43,43,paper)+circle(28,31,4,teal)+circle(51,31,4,blue)+circle(40,42,4,gold)+circle(28,54,4,blue)+circle(51,54,4,teal),
  sets:circle(31,41,17,teal)+circle(47,41,17,blue)+path('M39 26Q59 41 39 56Q19 41 39 26Z',gold),
  steps:rect(18,18,43,13,blue)+rect(18,35,43,13,gold)+rect(18,52,43,13,teal)+[25,42,59].map(y=>line(25,y,52,y)).join(''),
  balance:path('M39 26V61M26 63H53M17 34H61M23 34L15 50H31ZM55 34L47 50H63Z',gold)+circle(39,23,4,teal),
  arithmetic:rect(17,16,45,50,paper)+path('M25 36H54M25 52H54M40 23V31M36 27H44')+circle(51,42,3,teal)+circle(33,59,3,gold),
  exponent:rect(16,32,31,27,teal)+rect(47,19,14,15,gold)+path('M26 40H32V51M24 51H36'),
  multiply:rect(19,24,42,34,paper)+path('M27 31L47 51M47 31L27 51')+circle(54,37,3,teal),
  division:rect(17,24,45,34,paper)+line(22,41,57,41)+circle(39,33,3,blue)+circle(39,49,3,teal),
  estimate:path('M13 38Q19 29 29 36T46 38T66 34M13 48Q19 39 29 46T46 48T66 44')+circle(20,24,4,gold)+circle(51,57,4,teal),
  equation:rect(13,26,23,29,teal)+rect(45,26,23,29,blue)+path('M34 37H46M34 45H46'),
  route:path('M18 55H36V33H59')+path('M54 28L60 33L54 38')+circle(18,55,5,gold)+circle(36,43,3,teal),
  pattern:rect(14,34,13,15,teal)+circle(36,42,7,gold)+rect(46,34,13,15,teal)+path('M64 42H71'),
  checklist:rect(22,17,35,47,paper)+path('M27 29l3 3 4-6M38 30H50M27 42l3 3 4-6M38 43H50M38 55H50'),
  question:path('M31 34c0-11 17-11 17 0 0 7-9 7-9 14')+circle(39,56,2,ink),
  hand:path('M26 44l-5-8q-2-5 3-6l9 11V22q0-4 5-4 4 0 4 4v14q5-6 9-1 8-3 8 7v9q-1 12-15 13-13 0-18-20Z',gold),
  eye:path('M16 41Q39 16 63 41Q39 65 16 41Z',paper)+circle(39,41,9,teal),
  light:path('M31 53V48Q20 37 28 27Q39 14 50 27Q58 37 47 48V53Z',gold)+path('M32 58H46M35 64H43'),
  check:path('M22 41L35 54L58 27')
};
function picture(name){
 return `<svg viewBox="0 0 80 80" aria-hidden="true" focusable="false" stroke="${ink}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${iconArt[name]}</svg>`;
}
export const labGlyph=picture;
const category={
  'power-ten':'exponent','power-tiles':'exponent','column-calculation':'arithmetic','partial-sums-properties':'arithmetic','like-terms':'arithmetic','rational-operation':'fraction','rational-equation':'equation',
  'algebra':'balance','equation-blocks':'balance','monomial':'exponent','sentence-groups':'equation','expression-label':'equation','translate-operation':'equation','estimate-sums':'estimate',
  'divide-tens':'division','division-estimate':'division','division-zero':'division','division-display':'division','estimate-product':'estimate','ten-product':'multiply','estimate-percent':'estimate',
  'odd-pattern':'pattern','reverse-plan':'route','seating-plan':'route','logic-plan-grade8':'route','savings-plan':'bars','transport-plan':'route','ordered-list-plan':'checklist','guess-check4':'checklist','guess-check8':'checklist',

 place:'place','place-strip':'place','compare':'place',
 dots:'plot',stem:'plot',scatter:'plot','points-number-line':'number','number-line':'number','root-bounds':'number','decimal-measure':'number','inequality-line':'number','rational-order':'number',
 fractions:'fraction',hundredths:'fraction','part-operation':'fraction','mixed-number':'fraction','fraction-share':'fraction','rational-equivalence':'fraction','mixed-decimal-display':'fraction','percent-models':'fraction','pie':'fraction',
 area:'area','composite-area':'area','square-count-plan':'area',border:'perimeter',
 volume:'solid',prism:'solid','solid-match':'solid','solid-parts':'solid','pyramid-cone':'solid','surface-net':'solid','pyramid-surface':'solid','measure-sphere':'solid',
 angle:'angle','line-angles':'angle','figure-symmetry':'angle','mirror-fold':'angle','line-construction':'angle','line-ray-segment':'angle',linear:'graph',graph:'graph','function-map':'graph','coordinate-point':'graph','coordinate-distance':'graph','transform-grid':'graph','relation-differences':'graph',
 circle:'circle',triangle:'triangle','triangle-construction':'triangle',sides:'triangle','polygon-similarity':'triangle','polygon-interior':'triangle','kite-diagonals':'angle','quadrilateral-edges':'perimeter','flat-shapes':'triangle',construction4:'perimeter',
 bars:'bars','paired-bars':'bars','box-plot':'bars',histogram:'bars','ratio-table':'bars','frequency-table':'bars','daily-table':'bars','frequency-plan8':'bars','partial-product':'area','products-by-factor':'area','products-by-place':'area','factor':'area','grids':'area','grouping-choice':'area',
 ruler:'ruler','drawing-scale':'ruler','measurement-logic':'ruler',clocks:'clock',scale:'scale','matter-properties':'scale',cylinder:'vial',solution:'vial',ph:'vial',
 water:'thermometer',heat:'thermometer','heat-contact':'thermometer',planets:'planets','earth-rotation':'planets','lunar-phases':'planets','light-years':'planets',cells:'cell',plant:'plant',ecosystem:'plant','wetland-water':'plant',
 'habitat-adaptation':'turtle','animal-groups':'turtle','kingdom-evidence':'life','skin-barrier':'cell','life-stages':'life','fossil-imprint':'layers',
 'lung-volume':'lungs',digestion:'organs','body-systems':'organs','endocrine-signal':'organs',blood:'flow','nutrient-role':'food',chain:'food',
 wave:'wave','sound-pitch':'wave','lens-focus':'optic','surface-friction':'motion','work-energy':'motion','arm-motion':'motion',pressure:'pressure','air-altitude':'pressure','soil-infiltration':'layers','runoff-path':'layers',
 outcomes:'chance','probability-bag':'chance','coin-outcomes':'chance','compound-events':'chance','sample-predict':'chance','probability-plan':'chance','number-families':'sets','set-tiles':'sets','venn-plan':'sets',
 'parts-tape':'fraction','decimal-model-plan':'fraction','decimal-mixed':'fraction','fraction-decimal-mixed':'fraction','mental-percent':'fraction','reasonable-percent':'number','product-bounds':'number','shape-pattern-plan':'area','polyomino-model':'area'
};
const named={'uniform-motion':'motion','constant-acceleration':'motion','habitat-adaptation':'turtle','balanced-food':'food','division-remainder':'area'};
export function labTile(id,kind){
 return '<span class="q-lab-tile" data-lab-symbol="'+(named[id]||category[kind]||'steps')+'">'+picture(named[id]||category[kind]||'steps')+'</span>';
}

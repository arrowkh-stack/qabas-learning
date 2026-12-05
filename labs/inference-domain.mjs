// Classify the question shown to the learner, independently of the exercise's phase or model.
// Direct recall, reading, recognising and routine computation are Knowing. The remaining
// items apply a model or procedure unless they require a relationship or multi-step inference.
const knowing=new Set([
  'place','hundredths','planets','digestion','median-mode','rectangle-perimeter','square-root',
  'place-millions','sort-wholes','round-wholes','factor-arrays','powers-of-ten','fractions-of-whole',
  'compare-fractions','add-like-fractions','subtract-like-fractions','add-decimals','subtract-decimals',
  'power-tiles','scientific-notation','ecosystem-factors','whole-add','whole-subtract','zero-borrow',
  'multiply-no-carry','multiply-carry','partial-products','classify-angle','estimate-sums','frequency-table',
  'center-range','blood-flow','rational-order','both-sides','stem-leaves','lens-focus','lung-volume','limb-lever',
  'bar-reading','addition-function','product-function','whole-equation','vertical-line','parallel-line',
  'decimal-order','decimal-rounding','solid-parts','partial-sums-properties','divide-tens','division-zero',
  'represent-rational','multiply-rational','divide-rational','add-rational','solve-rational','body-systems',
  'balanced-food','endocrine-signal','life-stages','solid-match','flat-shapes','line-ray-segment',
  'transform-tiles','slope-intercept','monomial-product','monomial-quotient','monomial-power',
  'deviation-spread','expression-sentence','estimate-product-one','multiply-large-one','multiply-zero',
  'multiply-multiple-ten','estimate-product-two','multiply-three-two','multiply-large-two',
  'division-two-digits','division-three-digits','estimate-decimal','number-pattern-plan',
  'mental-percent','exact-or-estimate','decimal-model-plan',
]);
const reasoning=new Set([
  'area','circle-measures','direct-variation','pressure-area','measure-sphere','ecosystem-changes',
  'runoff-path','table-rule','reasonable-percent','logic-plan-grade8','guess-check-grade4',
  'ordered-list-plan','measurement-logic','simpler-area-plan','algebra-model-plan','probability-model-plan',
]);

export function inferenceDomain(lab) {
  if(reasoning.has(lab.id)) return 'الاستدلال';
  return knowing.has(lab.id)?'المعرفة':'التطبيق';
}

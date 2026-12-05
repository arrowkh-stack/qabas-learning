const unitIcons = {
  timss4math:['math','math','report','math','math','math','math','geometry','geometry','ruler','fractions','fractions'],
  timss8math:['map','fractions','geometry','ruler','fractions','geometry','ruler','math','report','report','games'],
  timss4science:['cell','leaf','water','earth','body','leaf','animal','motion','energy','earth'],
  timss8science:['water','heart','body','earth','heat','sound','motion','cell','earth','motion'],
};
const topics = [
  [/^water$/, 'water-state'],
  [/matter-properties/, 'density'],
  [/body-systems|digestion|lung-volume|balanced-food|life-stages/, 'body'],
  [/solution/, 'water'],
  [/heat|temperature/, 'heat'],
  [/sound|wave/, 'sound'],
  [/light|lens|prism|energy|endocrine/, 'energy'],
  [/friction|motion|force|pressure|acceleration|lever/, 'motion'],
  [/animal|habitat|food-chain|adaptation/, 'animal'],
  [/cell|kingdom|defense/, 'cell'],
  [/blood|heart/, 'heart'],
  [/plant|ecosystem/, 'leaf'],
  [/earth|lunar|planet|altitude|soil|fossil|runoff/, 'earth'],
  [/histogram|bar-reading|bars|dot-plot|line-readings|frequency-table|median|scatter|box-plot|stem-leaves|display-choice|deviation/, 'report'],
  [/length|capacity|mass-scale|measure|perimeter|drawing-scale|coordinate-distance/, 'ruler'],
  [/fraction|decimal|percent|pie-sectors|rational/, 'fractions'],
  [/geometry|rectangle|prism|angle|triangle|solid|shape|polygon|symmetry|mirror|construct|volume|area|pythagoras|pyramid|cone|sphere/, 'geometry'],
  [/elapsed-time/, 'daily'],
  [/die|dice|outcome|probability|compound-events|sample-predict/, 'games'],
];

export const chapterNumber = lab => Number(lab.lesson.split('-')[0]);
export const unitIcon = (path, chapter) => unitIcons[path][chapter-1];
export const experimentIcon = lab => topics.find(([pattern])=>pattern.test(lab.id))?.[1] ||
  unitIcon(lab.path,chapterNumber(lab));

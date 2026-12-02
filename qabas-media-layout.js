/* Pedagogical sizing rules. Image dimensions constrain fit but don't assign a role. */
((root)=>{
  const defaults=Object.freeze({
    decorative:[24,46,30], reference:[39,65,49], information:[69,126,88],
    analytical:[94,169,112], workspace:[100,174,0], choices:[85,148,112],
    composite:[94,169,126], unreviewed:[100,178,158]
  });
  const kinds=Object.freeze({axis:'information','raster-axis':'information',dot:'analytical',table:'analytical',
    chart:'analytical',drawing:'workspace',diagram:'reference',source:'unreviewed'});
  const geometry={
    5:'composite',9:'information',10:'reference',12:'analytical',13:'choices',14:'choices',
    15:'composite',16:'choices',17:'choices',19:'decorative',20:'reference',22:'analytical'
  };
  const spatial={6:'analytical',11:'choices',12:'choices',15:'information',16:'choices',17:'choices'};
  const data=[8,9,11,13,15,16,17,18,19,25,26,27];
  const reviewed=Object.freeze(Object.fromEntries([
    ...Object.entries(geometry).map(([number,role])=>['timss4math-source-memo2-shapes-'+number,role]),
    ...Object.entries(spatial).map(([number,role])=>['timss4math-source-memo2-spatial-'+number,role]),
    ...data.map(number=>['timss4math-source-memo1-data-'+number,'analytical']),
    ['timss4math-source-memo2-measure-1','analytical'],['timss4math-source-memo2-measure-26','information'],
    ['timss4math-source-memo2-measure-27','information'],['timss4math-source-memo2-measure-28','information']
  ]));
  const examples=new Set(['compact','comparison']);
  // The data excerpts take less vertical space on paper while retaining their original proportions.
  const paperExcerptHeights=Object.fromEntries(Object.entries({8:78,11:78,15:68,16:70,18:70,26:69,27:69})
    .map(([number,height])=>['timss4math-source-memo1-data-'+number,height]));
  const trimmed=Object.freeze({
    'timss4math-source-memo2-shapes-19':[214,479],
    'timss4math-source-memo2-shapes-20':[344,548]
  });

  function graph(id,original) {
    if (!Object.hasOwn(trimmed,id)) return original;
    const [width,height]=trimmed[id];
    return {width,height,src:'./assets/assessment-questions/'+id+'-graph-display.webp'};
  }

  function profile(kind,metadata={}) {
    const {id,mediaRole,visualLayout,detailDensity,answerDependency,containsLabels,containsMeasurements,containsScale,
      requiresDrawing,requiresPreciseReading,preserveScale,manualOverride}=metadata;
    const scale=Number(preserveScale && manualOverride?.scaleWidthMm);
    const physicalScale=Number.isFinite(scale) && scale>0 && scale<=178?scale:0;
    let role=requiresDrawing?'workspace':mediaRole || (visualLayout==='compact'?'reference':visualLayout==='comparison'?'information':
      reviewed[id] || (answerDependency===false?'decorative':undefined));
    if (!role && (requiresPreciseReading || containsScale || detailDensity==='high')) role='analytical';
    if (!role && (containsLabels || containsMeasurements)) role='information';
    if (!Object.hasOwn(defaults,role)) role=kinds[kind] || 'reference';
    let [screenPercent,printMm,maxHeightMm]=defaults[role];
    if (role==='unreviewed' && metadata.assetType==='excerpt') [screenPercent,printMm,maxHeightMm]=[70,76,52];
    if (visualLayout==='compact') [screenPercent,printMm,maxHeightMm]=[34,43,34];
    if (visualLayout==='comparison') [screenPercent,printMm,maxHeightMm]=[83,127,56];
    const bounded=(value,min,max,fallback)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
    const overrides=manualOverride || {};
    screenPercent=bounded(overrides.screenPercent,15,100,screenPercent);
    printMm=physicalScale || bounded(overrides.printMm,30,178,printMm);
    maxHeightMm=physicalScale?0:bounded(overrides.maxHeightMm,20,220,maxHeightMm);
    const zoom=role!=='workspace' && (metadata.allowZoom ?? (Boolean(requiresPreciseReading) ||
      ['information','analytical','choices','composite','unreviewed'].includes(role)));
    const paperHeightMm=physicalScale?0:paperExcerptHeights[id] || maxHeightMm;
    return {role,screenPercent,printMm,maxHeightMm,paperHeightMm,zoom,physicalScale,reviewed:Boolean(reviewed[id] || examples.has(visualLayout) || mediaRole)};
  }

  function attrs(layout) {
    return ' data-media-role="'+layout.role+'"'+(layout.physicalScale?' data-physical-scale':'')+
      (layout.reviewed?' data-media-reviewed':'')+' style="--media-screen:'+layout.screenPercent+'%;--media-paper:'+layout.printMm+
      'mm;--media-max-height:'+(layout.maxHeightMm?layout.maxHeightMm+'mm':'none')+
      ';--media-paper-height:'+(layout.paperHeightMm?layout.paperHeightMm+'mm':'none')+'"';
  }

  const api=Object.freeze({profile,attrs,graph,reviewed});
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  root.QabasMediaLayout=api;
})(globalThis);

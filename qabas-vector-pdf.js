/* The report layout uses one coordinate system for print-sized vector output. */
(() => {
  const base=new URL('.',document.currentScript.src);
  const bidi=bidi_js();
  const fontSources={body:'fonts/pdf/PlexBody.ttf',strong:'fonts/pdf/PlexStrong.ttf',
    heading:'fonts/pdf/KufiHeading.ttf',symbols:'fonts/NotoSansSymbols2-PDF.ttf'};
  let fontData;
  let shaping;
  const local=value=>{
    const url=new URL(value,base);
    if(url.protocol!=='data:'&&(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))) {
      throw Error('Only local report artwork is supported');
    }
    return url;
  };
  async function read(url) {
    const response=await fetch(local(url),{credentials:'same-origin'});
    if(!response.ok) throw Error('Unable to load PDF asset');
    return response;
  }
  async function binary(path) {
    const url=local(path);
    for(let attempt=0;attempt<2;attempt++) {
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),12000);
      try {
        const response=await fetch(url,{signal:controller.signal,credentials:'same-origin',cache:attempt?'reload':'default'});
        if(!response.ok) throw Error('PDF resource HTTP '+response.status);
        return new Uint8Array(await response.arrayBuffer());
      } catch(error) {
        if(attempt) throw Error('Unable to load PDF resource: '+url.pathname.split('/').pop(),{cause:error});
      } finally {
        clearTimeout(timer);
      }
    }
  }
  function fonts() {
    fontData??=Promise.all(Object.entries(fontSources).map(async ([name,path])=>
      [name,await binary(path)])).catch(error=>{fontData=null;throw error;});
    return fontData;
  }
  function arabicShaping() {
    shaping??=Promise.all([
      import(new URL('vendor/educational-pdf/harfbuzz-module.js?defer=1',base).href),
      binary('vendor/educational-pdf/harfbuzz.wasm')
    ]).then(async ([engine,wasmBinary])=>{
      if(!WebAssembly.validate(wasmBinary)) throw Error('Invalid Arabic shaping module');
      await engine.initialize({wasmBinary});
      return engine;
    }).catch(error=>{shaping=null;throw error;});
    return shaping;
  }
  function textMap(font) {
    const hex=value=>value.toString(16).padStart(4,'0');
    const blocks=[];
    const mappings=font.unicode.flatMap((points,cid)=>{
      if(!points.length) return [];
      const value=String.fromCodePoint(...points);
      const utf16=Array.from({length:value.length},(_,index)=>hex(value.charCodeAt(index))).join('');
      return ['<'+hex(cid)+'> <'+utf16+'>'];
    });
    for(let start=0;start<mappings.length;start+=100) {
      const chunk=mappings.slice(start,start+100);
      blocks.push(chunk.length+' beginbfchar\n'+chunk.join('\n')+'\nendbfchar');
    }
    const cmap=font.document.ref();
    cmap.end(['/CIDInit /ProcSet findresource begin','12 dict begin','begincmap',
      '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >>',
      '/CMapName /Adobe-Identity-UCS def','/CMapType 2 def','1 begincodespacerange','<0000> <ffff>','endcodespacerange',
      ...blocks,'endcmap','CMapName currentdict /CMap defineresource pop','end','end'].join('\n'));
    return cmap;
  }
  function embedUnicodeFont(font) {
    const doc=font.document;
    const glyphs=[0], keys=new Map();
    const name=font.id.padEnd(6,'Q').replace(/\d/g,n=>String.fromCharCode(65+Number(n)))+'+'+font.font.postscriptName;
    font.cidFor=(glyphId,codes)=>{
      const key=glyphId+':'+codes.join(',');
      if(keys.has(key)) return keys.get(key);
      const cid=glyphs.length;
      if(cid>65535) throw Error('Too many distinct glyphs in this document');
      glyphs.push(font.subset.includeGlyph(glyphId));
      font.widths[cid]=font.font.getGlyph(glyphId).advanceWidth*font.scale;
      font.unicode[cid]=codes;
      keys.set(key,cid);
      return cid;
    };
    font.encode=function(text,features) {
      const {glyphs,positions}=this.layout(text,features);
      return [glyphs.map(glyph=>this.cidFor(glyph.id,glyph.codePoints.length?glyph.codePoints:[0x200b])
        .toString(16).padStart(4,'0')),positions];
    };
    font.embed=function(){
      const fontFile=doc.ref();fontFile.end(this.subset.encode());
      const mapping=new Uint8Array(glyphs.length*2);
      const view=new DataView(mapping.buffer);
      glyphs.forEach((gid,cid)=>view.setUint16(cid*2,gid));
      const map=doc.ref();map.end(mapping);
      const {minX,minY,maxX,maxY}=this.font.bbox;
      const descriptor=doc.ref({Type:'FontDescriptor',FontName:name,Flags:4,
        FontBBox:[minX,minY,maxX,maxY].map(value=>value*this.scale),ItalicAngle:this.font.italicAngle,
        Ascent:this.ascender,Descent:this.descender,CapHeight:(this.font.capHeight||this.font.ascent)*this.scale,
        StemV:0,FontFile2:fontFile});
      descriptor.end();
      const descendant=doc.ref({Type:'Font',Subtype:'CIDFontType2',BaseFont:name,
        CIDSystemInfo:{Registry:new String('Adobe'),Ordering:new String('Identity'),Supplement:0},
        FontDescriptor:descriptor,CIDToGIDMap:map,W:[0,this.widths]});
      descendant.end();
      this.dictionary.data={Type:'Font',Subtype:'Type0',BaseFont:name,Encoding:'Identity-H',
        DescendantFonts:[descendant],ToUnicode:textMap(this)};
      this.dictionary.end();
    };
  }
  const bidiControls=/\p{Bidi_Control}/gu;
  const numericPercents=/[٠-٩۰-۹0-9]+(?:[٫.][٠-٩۰-۹0-9]+)?٪/gu;
  const isolatePercents=value=>value.replace(numericPercents,number=>'\u2066\u202d'+number+'\u202c\u2069');
  const slotWidth=char=>globalThis.QabasQuestionView?.markerWidth(char)||0;
  function runs(value,direction,select) {
    const source=isolatePercents(value);
    const layout=source.replace(/[\ue100-\ue107]/g,slot=>'\ufffc');
    const embedding=bidi.getEmbeddingLevels(layout,direction);
    const reordered=bidi.getReorderedIndices(layout,embedding);
    const position=new Map(reordered.map((index,order)=>[index,order]));
    const groups=[];
    let offset=0;
    for(const char of source) {
      const index=offset;
      offset+=char.length;
      if(!char.replace(bidiControls,'')) continue;
      const level=embedding.levels[index], slot=slotWidth(char), font=slot?'answer-slot':select(char);
      let group=groups.at(-1);
      if(slot||group?.level!==level||group.font!==font||group.end!==index) {
        group={level,font,order:position.get(index),text:'',start:index,end:index,slot};
        groups.push(group);
      }
      group.text+=char;
      group.end=offset;
      group.order=Math.min(group.order,position.get(index));
    }
    return groups.sort((a,b)=>a.order-b.order);
  }
  const quarterTurn=Math.PI/2;
  const coordinate=value=>Number(value.toFixed(5));
  class Page {
    constructor(doc,faces,hb) {
      this.doc=doc;
      this.faces=faces;
      this.hb=hb;
      Object.assign(this,{font:'400 24px "IBM Plex Sans Arabic"',fillStyle:'#000000',strokeStyle:'#000000',
        direction:'rtl',textAlign:'right',textBaseline:'top',lineWidth:1,stack:[]});
    }
    save() {
      const {font,fillStyle,strokeStyle,direction,textAlign,textBaseline,lineWidth}=this;
      this.stack.push({font,fillStyle,strokeStyle,direction,textAlign,textBaseline,lineWidth});
    }
    restore() { Object.assign(this,this.stack.pop()); }
    shape(value,drawing=false) {
      const size=Number(/([\d.]+)px/.exec(this.font)?.[1]||24);
      const family=this.font.includes('Noto Kufi Arabic')?'heading':/^(?:600|700|bold)\b/.test(this.font)?'strong':'body';
      const choices=family==='heading'?[family,'body','symbols']:[family,'symbols'];
      const select=char=>choices.find(key=>this.faces.get(key).font.nominalGlyph(char.codePointAt(0)))||'symbols';
      const shaped=runs(value,this.direction,select);
      for(const part of shaped) {
        this.shapeRun(part,size,drawing);
      }
      return {size,shaped,width:shaped.reduce((n,part)=>n+part.width,0)};
    }
    shapeRun(part,size,drawing) {
      if(part.slot) {part.width=part.slot*size;return;}
      const {font,units,pdfFont}=this.faces.get(part.font);
      const {hb}=this;
      const buffer=new hb.Buffer();
      buffer.addText(part.text);
      buffer.guessSegmentProperties();
      buffer.setDirection(part.level%2?hb.Direction.RTL:hb.Direction.LTR);
      hb.shape(font,buffer);
      const glyphs=buffer.getGlyphInfosAndPositions();
      if(!drawing) {
        part.width=glyphs.reduce((advance,glyph)=>advance+glyph.xAdvance,0)*size/units;
        return;
      }
      const boundaries=[...new Set(glyphs.map(glyph=>glyph.cluster))].sort((a,b)=>a-b);
      const words=new Map(boundaries.map((start,index)=>[start,
        part.text.slice(start,boundaries[index+1]??part.text.length).replaceAll('\u00a0',' ')]));
      const anchors=new Map();
      for(const glyph of glyphs) {
        const prior=anchors.get(glyph.cluster);
        if(!prior||glyph.xAdvance>prior.xAdvance) anchors.set(glyph.cluster,glyph);
      }
      let advance=0;
      part.glyphs=glyphs.map(glyph=>{
        const {codepoint,cluster,xAdvance,xOffset,yOffset}=glyph;
        const isAnchor=anchors.get(cluster)===glyph;
        // RTL drawing order includes the characters that share a ligature glyph.
        const codes=Array.from(words.get(cluster),char=>char.codePointAt(0));
        const glyphId=isAnchor?pdfFont.cidFor(codepoint,part.level%2?codes.reverse():codes):null;
        const x=(advance+xOffset)*size/units,y=yOffset*size/units;
        advance+=xAdvance;
        return {glyphId,codepoint,cluster,x,y};
      });
      part.width=advance*size/units;
    }
    measureText(value) {
      const {size,width}=this.shape(value);
      return {width,actualBoundingBoxAscent:size*.72,actualBoundingBoxDescent:size*.06};
    }
    fillCenteredText(value,x,y) {
      const {size,shaped}=this.shape(value,true);
      let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity,advance=0;
      for (const part of shaped) {
        if(part.slot) {advance+=part.width;continue;}
        const {pdfFont,units}=this.faces.get(part.font);
        const factor=size/units;
        for (const glyph of part.glyphs) {
          const {minX,maxX,minY,maxY}=pdfFont.font.getGlyph(glyph.codepoint).bbox;
          left=Math.min(left,advance+glyph.x+minX*factor);
          right=Math.max(right,advance+glyph.x+maxX*factor);
          bottom=Math.min(bottom,glyph.y+minY*factor);
          top=Math.max(top,glyph.y+maxY*factor);
        }
        advance+=part.width;
      }
      if (!Number.isFinite(left)||!Number.isFinite(bottom)) return;
      this.save();
      this.textAlign='left';
      this.textBaseline='alphabetic';
      this.fillText(value,x-(left+right)/2,y+(top+bottom)/2);
      this.restore();
    }
    fillText(value,x,y,maxWidth=Infinity) {
      const {size,shaped,width}=this.shape(value,true);
      if(!shaped.length) return;
      const scale=Math.min(1,maxWidth/Math.max(1,width));
      let start=x-(this.textAlign==='center'?width*scale/2:this.textAlign==='right'?width*scale:0);
      const baseline=this.textBaseline==='alphabetic'?y:y+size*.86;
      this.doc.save().fillColor(this.fillStyle);
      if(scale<1) this.doc.scale(scale,1,{origin:[start,baseline]});
      for(const part of shaped) {
        part.x=start;
        start+=part.width;
        if(part.slot) {
          this.doc.save().lineWidth(1.35).strokeColor(this.fillStyle)
            .roundedRect(part.x+1,baseline-size*.80,part.width-2,size*1.05,3).stroke().restore();
          continue;
        }
        const {font,units}=this.faces.get(part.font);
        for(const glyph of part.glyphs) {
          if(glyph.glyphId!==null) continue;
          const path=font.glyphToPath(glyph.codepoint);
          if(path) this.doc.save().translate(part.x+glyph.x,baseline-glyph.y).scale(size/units,-size/units)
            .path(path).fill(this.fillStyle).restore();
        }
      }
      this.doc.transform(1,0,0,-1,0,this.doc.page.height);
      this.doc.addContent('BT');
      for(const part of shaped.sort((a,b)=>a.start-b.start)) {
        if(part.slot) continue;
        const {pdfFont}=this.faces.get(part.font);
        this.doc.page.fonts[pdfFont.id]??=pdfFont.ref();
        this.doc.addContent('/'+pdfFont.id+' '+coordinate(size)+' Tf');
        const textGlyphs=part.glyphs.filter(glyph=>glyph.glyphId!==null).sort((a,b)=>a.cluster-b.cluster);
        if(!textGlyphs.length) continue;
        if(part.level%2===0&&textGlyphs.every(glyph=>glyph.y===0)) {
          const commands=[];
          for(const [index,glyph] of textGlyphs.entries()) {
            commands.push('<'+glyph.glyphId.toString(16).padStart(4,'0')+'>');
            const next=textGlyphs[index+1];
            if(next) commands.push(coordinate(pdfFont.widths[glyph.glyphId]-(next.x-glyph.x)*1000/size));
          }
          this.doc.addContent('1 0 0 1 '+coordinate(part.x+textGlyphs[0].x)+' '+coordinate(this.doc.page.height-baseline)+' Tm');
          this.doc.markContent('Span',{actual:part.text.replaceAll('\u00a0',' ')});
          this.doc.addContent('['+commands.join(' ')+'] TJ');
          this.doc.endMarkedContent();
          continue;
        }
        for(const glyph of textGlyphs) {
          this.doc.addContent('1 0 0 1 '+coordinate(part.x+glyph.x)+' '+coordinate(this.doc.page.height-baseline+glyph.y)+' Tm');
          this.doc.addContent('<'+glyph.glyphId.toString(16).padStart(4,'0')+'> Tj');
        }
      }
      this.doc.addContent('ET').restore();
    }
    fillRect(x,y,w,h) { this.doc.rect(x,y,w,h).fill(this.fillStyle); }
    roundedRect(x,y,w,h,r,fill,stroke) {
      this.doc.save().lineWidth(1).roundedRect(x,y,w,h,r).fillAndStroke(fill,stroke).restore();
    }
    beginPath() {}
    arc(x,y,r,start,end) {
      const point=angle=>[x+r*Math.cos(angle),y+r*Math.sin(angle)];
      this.doc.moveTo(...point(start));
      const steps=Math.ceil((end-start)/quarterTurn);
      for(let i=0;i<steps;i++) {
        const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps;
        const [x1,y1]=point(a),[x2,y2]=point(b),curve=r*4/3*Math.tan((b-a)/4);
        this.doc.bezierCurveTo(x1-curve*Math.sin(a),y1+curve*Math.cos(a),x2+curve*Math.sin(b),y2-curve*Math.cos(b),x2,y2);
      }
    }
    fill() { this.doc.fill(this.fillStyle); }
    stroke() { this.doc.lineWidth(this.lineWidth).stroke(this.strokeStyle); }
    drawImage(image,x,y,width,height) {
      if(image.svg) {
        const graphic=image.svg.cloneNode(true);
        const texts=[...graphic.querySelectorAll('text')];
        const shaped=graphic.hasAttribute('data-pdf-shaped-labels');
        const labels=shaped?texts:[];
        const labelColor=graphic.getAttribute('fill')||this.fillStyle;
        const labelSize=Number(graphic.getAttribute('font-size'))||13;
        labels.forEach(label=>label.remove());
        if(!shaped) {
          // The SVG renderer encodes these controls as visible missing glyphs.
          for(const label of texts) {
            const walker=graphic.ownerDocument.createTreeWalker(label,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_CDATA_SECTION);
            for(let node=walker.nextNode();node;node=walker.nextNode()) {
              node.data=node.data.replace(bidiControls,'');
            }
          }
        }
        graphic.setAttribute('width',String(width));
        graphic.setAttribute('height',String(height));
        SVGtoPDF(this.doc,graphic,x,y,{width,height,assumePt:true,fontCallback:(family,bold)=>
          /Kufi/i.test(family)?'heading':bold?'strong':'body'});
        if(labels.length){
          const scale=width/image.naturalWidth;
          this.save();
          this.font='400 '+labelSize*scale+'px "IBM Plex Sans Arabic"';
          this.textBaseline='alphabetic';
          for(const label of labels){
            this.direction=label.dataset.labelDirection||'rtl';
            this.fillStyle=label.getAttribute('fill')||labelColor;
            this.textAlign={middle:'center',end:'right'}[label.getAttribute('text-anchor')]||'left';
            this.fillText(label.textContent,x+Number(label.getAttribute('x'))*scale,y+Number(label.getAttribute('y'))*scale);
          }
          this.restore();
        }
      } else {
        this.doc.image(image.png,x,y,{width,height});
      }
    }
  }
  async function svgAsset(src) {
    const graphic=new DOMParser().parseFromString(await (await read(src)).text(),'image/svg+xml').documentElement;
    return svg(graphic);
  }
  function svg(graphic) {
    const [, ,width,height]=(graphic.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
    return {svg:graphic,naturalWidth:width||Number.parseFloat(graphic.getAttribute('width'))||320,
      naturalHeight:height||Number.parseFloat(graphic.getAttribute('height'))||180};
  }
  async function bitmap(src,masks=[]) {
    const image=new Image();
    image.src=local(src).href;
    await image.decode();
    const canvas=document.createElement('canvas');
    const width=canvas.width=image.naturalWidth,height=canvas.height=image.naturalHeight;
    const context=canvas.getContext('2d');
    context.drawImage(image,0,0);
    for(const {style} of masks) {
      context.fillStyle=style.backgroundColor||'#fff';
      context.fillRect(parseFloat(style.left)*width/100,parseFloat(style.top)*height/100,
        parseFloat(style.width)*width/100,parseFloat(style.height)*height/100);
    }
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob) throw Error('Unable to prepare report image');
    return {png:await blob.arrayBuffer(),naturalWidth:width,naturalHeight:height};
  }
  async function create(title) {
    const [dataByFont,hb]=await Promise.all([fonts(),arabicShaping()]);
    const doc=new PDFDocument({autoFirstPage:false,bufferPages:true,margin:0,lang:'ar',
      info:{Title:title,Creator:'Qabas for Learning',Subject:'تقرير تعليمي'}});
    doc._root.data.ViewerPreferences=doc.ref({Direction:'R2L'});
    const result=new Promise((resolve,reject)=>{
      const chunks=[];
      doc.on('data',chunk=>chunks.push(new Uint8Array(chunk)));
      doc.on('end',()=>resolve(new Blob(chunks,{type:'application/pdf'})));
      doc.on('error',reject);
    });
    const faces=new Map();
    for(const [name,data] of dataByFont) {
      doc.registerFont(name,data).font(name);
      const blob=new hb.Blob(data.buffer);
      const face=new hb.Face(blob);
      faces.set(name,{font:new hb.Font(face),units:face.upem,pdfFont:doc._font});
      embedUnicodeFont(doc._font);
    }
    const context=new Page(doc,faces,hb);
    return {
      page(width,height) { doc.addPage({size:'A4',margin:0}).scale(doc.page.width/width,doc.page.height/height);return context; },
      switchToPage(index) { doc.switchToPage(index);return context; },
      setReport(value) {
        if(value)doc.file(new TextEncoder().encode(value).buffer,{
          name:'qabas-report-v1.txt',type:'text/plain',description:'Qabas educational report data',relationship:'Data'
        });
      },
      finish() { doc.end();return result; }
    };
  }
  globalThis.QabasVectorPdf=Object.freeze({create,bitmap,svg,svgAsset});
})();

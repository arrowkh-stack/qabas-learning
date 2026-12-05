function compatible(current,next) {
  return current && current.nodeType===next.nodeType && current.nodeName===next.nodeName &&
    current.namespaceURI===next.namespaceURI;
}
function syncNode(current,next) {
  if(current.nodeType!==1){
    if(current.nodeValue!==next.nodeValue)current.nodeValue=next.nodeValue;
    return;
  }
  for(const attr of [...current.attributes]){
    if(attr.name==='open'&&current.matches('details[data-visual-details]'))continue;
    if(!next.hasAttributeNS(attr.namespaceURI,attr.localName))current.removeAttributeNS(attr.namespaceURI,attr.localName);
  }
  for(const attr of next.attributes){
    if(current.getAttributeNS(attr.namespaceURI,attr.localName)!==attr.value)
      current.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
  }
  syncChildren(current,next);
}
function syncChildren(current,next) {
  const available=[...current.childNodes];
  const incoming=[...next.childNodes];
  incoming.forEach((node,index)=>{
    const previous=available[index];
    if(compatible(previous,node))syncNode(previous,node);
    else if(previous)previous.replaceWith(node);
    else current.append(node);
  });
  for(const extra of available.slice(incoming.length))extra.remove();
}
export function updateScene(host,markup) {
  const template=host.ownerDocument.createElement('template');
  template.innerHTML=markup;
  syncChildren(host,template.content);
}

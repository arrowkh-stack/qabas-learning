const ink='#254b50',teal='#66b1a8',gold='#e7ba64',paper='#fff4d8';
const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path=(d,fill='none')=>`<path d="${d}" fill="${fill}"/>`;
const iconArt={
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
export function labTile(name) {
  const artwork=globalThis.QabasIcons.html(name);
  return artwork?'<span class="q-lab-tile" data-lab-symbol="'+name+'" aria-hidden="true">'+artwork+'</span>':'';
}

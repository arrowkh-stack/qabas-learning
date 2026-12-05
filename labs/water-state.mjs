// Enthalpy per gram relative to ice at 0 °C, at approximately 1 atm.
const ICE_HEAT=2.1,WATER_HEAT=4.18,STEAM_HEAT=2.0,FUSION=334,VAPORIZATION=2256;
const boiling=FUSION+100*WATER_HEAT;
const steam=boiling+VAPORIZATION;
export const phaseEdges=[0,FUSION,boiling,steam];
export const energyBounds=[-20*ICE_HEAT,steam+20*STEAM_HEAT];
export function energyForTemperature(temperature){
  if(temperature<0)return temperature*ICE_HEAT;
  if(temperature===0)return FUSION/2;
  if(temperature<100)return FUSION+temperature*WATER_HEAT;
  if(temperature===100)return boiling+VAPORIZATION/2;
  return steam+(temperature-100)*STEAM_HEAT;
}
export function waterState(energy){
  const q=Math.min(energyBounds[1],Math.max(energyBounds[0],energy));
  let temperature,ice=0,liquid=0,gas=0,phase;
  if(q<=0){temperature=q/ICE_HEAT;ice=1;phase='ثلج';}
  else if(q<FUSION){temperature=0;liquid=q/FUSION;ice=1-liquid;phase='ثلج وماء';}
  else if(q<=boiling){temperature=(q-FUSION)/WATER_HEAT;liquid=1;phase='ماء سائل';}
  else if(q<steam){temperature=100;gas=(q-boiling)/VAPORIZATION;liquid=1-gas;phase='ماء وبخار';}
  else {temperature=100+(q-steam)/STEAM_HEAT;gas=1;phase='بخار ماء';}
  return {energy:q,temperature,ice,liquid,gas,phase};
}
export function moleculePhase(index,total,state){
  const share=(index+.5)/total;
  return share<state.ice?'ice':share<state.ice+state.liquid?'liquid':'gas';
}

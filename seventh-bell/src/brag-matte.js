// Remove only saturated export fringe, never tan skin, rust or amber vents.
export function bragMatte(r,g,b){
 return r>=130&&r>g*2.35&&r>b*1.5&&b<100
  ||r>=140&&g>=110&&b<70&&g>=r*.8&&Math.min(r,g)>b*2.6
  ||g>=95&&g>r*1.2&&g>b*1.75;
}

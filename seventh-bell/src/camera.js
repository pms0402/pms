const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*Math.min(.08,Math.max(0,dt))));
// Visual state only. Jump physics, aim, attack inputs and scene bounds are not
// changed by the camera. A small jump keeps its landing surface in view.
export class CameraMotion{
 constructor(){this.floor=null;this.look=0;this.yTarget=null;}
 reset(p){this.floor=p.y;this.look=0;this.yTarget=p.y;}
 update(p,dt,height,anchor=.72){
  if(this.floor===null)this.reset(p);
  const moving=p.grounded&&!p.action&&Math.abs(p.vx)>18;
  this.look=ease(this.look,moving?clamp(p.vx*.20,-34,34):0,4,dt);
  if(p.grounded)this.floor=ease(this.floor,p.y,9,dt);
  else if(p.y<this.floor-88)this.floor=p.y+88;
  else if(p.y>this.floor+48)this.floor=p.y-48;
  this.yTarget=this.floor-height*anchor;
  return{look:this.look,y:this.yTarget};
 }
 follow(position,target,dt,axis='x'){
  const difference=target-position,dead=axis==='x'?5:2;
  return Math.abs(difference)<=dead?position:ease(position,target-Math.sign(difference)*dead,axis==='x'?5.8:6,dt);
 }
}

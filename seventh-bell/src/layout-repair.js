const moved=new Set(['foundryPower','harborBeacon']);

// Preserve old saves, including loose coins, when the small raised landing or
// a shifted locked door now occupies their body. Correct only local overlap.
export function repairedLayoutPosition(p,world,profile){
 const step=world.platforms.find(q=>q.layoutRepair&&p.x>=q.x&&p.x<=q.x+q.w&&p.y>q.y+2&&p.y<q.y+q.h);
 if(step)return{x:p.x,y:step.y};
 const b={x:p.x-p.w/2,y:p.y-p.h,w:p.w,h:p.h};
 const gate=world.gates.find(q=>q.route&&moved.has(q.key)&&!profile.routes[q.key]&&!profile.flags[q.owner]&&b.x<q.x+q.w&&b.x+b.w>q.x&&b.y<q.y+q.h&&b.y+b.h>q.y);
 return gate?{x:gate.x-p.w/2-8,y:gate.y+gate.h}:null;
}

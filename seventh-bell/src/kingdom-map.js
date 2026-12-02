import {BOSS_ORDER} from './bosses.js';
import {journeyAt,mainChapter,sceneBounds} from './journey-data.js';
import {gateActive} from './world.js';
export const MAP_NAMES=['성벽','대성당','제철도시','서고','왕궁','항구','종탑'];
export function mapScope(g){
 const journey=journeyAt(g.p.x),bounds=sceneBounds(g.p.x,g.world.w,g.world);
 const left=journey?journey.start:Math.max(bounds.left,Math.min(g.p.x-850,bounds.right-1800));
 const right=journey?journey.end:Math.min(bounds.right,left+1800);
 const chapter=journey?.from||mainChapter(g.p.x);
 return{left,right,chapter,journey,known:Math.max(chapter,1+BOSS_ORDER.filter(id=>g.profile.flags[id]).length)};
}
export function paintKingdomMap(c,g){
 const {left,right,chapter,journey,known}=mapScope(g),w=c.canvas.width,h=c.canvas.height;
 const icon=Math.max(1,w/(c.canvas.clientWidth||w));
 const mx=x=>28+(x-left)/(right-left)*(w-56);
 const visible=q=>q.x+q.w>=left&&q.x<=right&&!q.ceiling&&!q.mapBoundary;
 const platforms=g.world.platforms.filter(visible).filter(q=>(!q.journey||q.journey===journey?.id)&&(!q.echo||g.profile.flags.echo)&&(!q.memory||g.profile.flags.memory)&&(!q.voice||g.profile.flags.voice)&&(!q.index||g.profile.flags.index)&&(!q.routeMode||g.profile.routes.archiveShift)&&(!q.bridge||g.profile.routes[q.bridge])&&(!q.resonance||g.profile.flags.resonance)&&(!q.tide||g.profile.flags.tide));
 const ys=platforms.filter(q=>Math.abs(q.y-g.p.y)<650).map(q=>q.y),top=Math.min(g.p.y-160,...ys),bottom=Math.max(g.p.y+100,...ys),my=y=>40+(y-top)/Math.max(260,bottom-top)*(h-80);
 c.clearRect(0,0,w,h);c.fillStyle='#101d26';c.fillRect(0,0,w,h);
 c.save();c.beginPath();c.rect(24,20,w-48,h-40);c.clip();
 for(const q of platforms){c.fillStyle=q.echo?'#82aaa3':q.oneway?'#9c9e90':'#667c85';c.fillRect(mx(q.x),my(q.y),Math.max(2,q.w/(right-left)*(w-56)),q.oneway?3:6);}
 for(const m of g.world.movers||[]){if(m.x<left||m.x>right||m.enabled&&!g.profile.routes[m.enabled])continue;const x=mx(m.x+m.w/2);c.strokeStyle='#718e91';c.beginPath();c.moveTo(x,my(m.top??m.cy??m.y));c.lineTo(x,my(m.bottom??m.cy??m.y));c.stroke();c.fillStyle='#acb8ac';c.fillRect(x-5*icon,my(m.y)-icon,10*icon,3*icon);}
 for(const gate of g.world.gates){if(gate.x<left||gate.x>right||!gateActive(g,gate.id))continue;c.fillStyle='#c59274';c.fillRect(mx(gate.x)-icon,my(gate.y),2*icon,Math.min(28,gate.h/7)*icon);}
 for(const o of g.world.objects){if(o.x<left||o.x>right||o.type!=='shrine')continue;const x=mx(o.x),y=my(o.y);c.fillStyle=g.profile.rested.includes(o.checkpoint)?'#e0c28e':'#778786';c.fillRect(x-3*icon,y-11*icon,6*icon,8*icon);}
 const x=mx(g.p.x),y=my(g.p.y);c.fillStyle='#ecedcf';c.beginPath();c.moveTo(x,y-15*icon);c.lineTo(x-5*icon,y-23*icon);c.lineTo(x+5*icon,y-23*icon);c.fill();c.fillRect(x-icon,y-11*icon,2*icon,8*icon);c.restore();
 return{left,right,chapter,known};
}

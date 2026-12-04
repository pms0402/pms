import {nativeEnemyPose} from './enemy-species.js';

// Royal guard silver armour, measured on the actual 128px attack cells.
// Bounds include helmet, breastplate and planted legs, but exclude the sword,
// shield and red cape. The lean in a cut/recovery is part of the body pose.
const ROYAL_BODY = [
 [[46,52,83,117],[59,53,91,117],[58,53,91,117],[56,53,91,116],[65,54,98,116],[64,53,97,116]],
 [[41,53,82,117],[44,57,83,117],[45,60,83,116],[44,64,86,116],[47,67,88,116],[47,68,90,116]],
 [[43,59,85,117],[48,60,89,117],[48,62,89,117],[48,76,85,116],[44,88,94,116],[43,96,102,116]]
];
const ROYAL_GAIT_CROWNS=[22,22,23,23,23,23,27,28,28,28,28,28,23,23,23,23,23,24,26,27,27,27,27,28];

export function enemyHurtbox(e){
 if(e.type!=='royalguard'||e.boss||e.miniboss||e.training)return{x:e.x-e.w/2,y:e.y-e.h,w:e.w,h:e.h};
 const pose=nativeEnemyPose(e);
 // The dedicated gait is shorter in source pixels but has the same body
 // height in the world. Avoid making a moving knight's head untouchable.
 if(pose.gait){const h=(pose.foot-ROYAL_GAIT_CROWNS[pose.frame])*pose.size/128;return{x:e.x+(e.dir<0?-15.5:-14.5),y:e.y-h,w:30,h};}
 const box=ROYAL_BODY[pose.row]?.[pose.col];
 if(!box)return{x:e.x-15,y:e.y-58,w:30,h:58};
 const scale=pose.size/128,[left,top,right,bottom]=box,
       x0=(left-pose.root)*scale,x1=(right-pose.root)*scale;
 return{x:e.x+(e.dir<0?-x1:x0),y:e.y+(top-pose.foot)*scale,w:x1-x0,h:(bottom-top)*scale};
}

export function enemyHurtCenter(e){const r=enemyHurtbox(e);return{x:r.x+r.w/2,y:r.y+r.h/2};}

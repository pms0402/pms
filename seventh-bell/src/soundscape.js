// Seven original motifs and restrained room sounds. Shared harmony makes the
// physical connecting corridors blend without restarting a song on a border.
export const SOUNDSCAPES=[
 {notes:[146.83,196,174.61,130.81],drone:73.42,cutoff:520,air:.003,kind:'wind'},
 {notes:[146.83,220,293.66,196],drone:73.42,cutoff:1100,air:.002,kind:'choir'},
 {notes:[98,110,146.83,130.81],drone:49,cutoff:340,air:.004,kind:'forge'},
 {notes:[164.81,220,196,123.47],drone:82.41,cutoff:1700,air:.0015,kind:'paper'},
 {notes:[146.83,185,220,164.81],drone:73.42,cutoff:650,air:.002,kind:'hall'},
 {notes:[110,146.83,164.81,130.81],drone:55,cutoff:450,air:.004,kind:'sea'},
 {notes:[73.42,146.83,196,138.59],drone:36.71,cutoff:800,air:.0025,kind:'clock'}
];
export function soundscapeAt(environment={from:1,to:1,mix:0}){
 const a=SOUNDSCAPES[environment.from-1]||SOUNDSCAPES[0],b=SOUNDSCAPES[environment.to-1]||a,t=environment.mix||0;
 return{a,b,t};
}
export function stepSurface(environment,p){return p.support?.mover?'wood':[3,6,7].includes(environment.from)?'iron':environment.from===4?'wood':'stone';}

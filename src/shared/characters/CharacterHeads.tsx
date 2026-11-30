import React from 'react';
import {interpolate} from 'remotion';

/**
 * Art-directed front-facing vector heads for SHALÓM.
 *
 * Local face landmarks run from the exposed hairline to the chin.
 * Adam: y -29 to 27.6, cheek width 48. Eve: y -34.1 to 25.7, width 49.
 *
 * All SVG elements are independently identifiable for secondary animation.
 * No CSS animation, time, randomness, bitmaps or raster filters.
 */
export type CharacterKind='adam'|'eve';
/** Optional acting controls. Without them the head renders exactly as in Episode 01. */
export interface FaceState{
 closed?:number;   // 0 eyes open … 1 eyes shut
 gazeX?:number;    // -1 … 1
 gazeY?:number;    // -1 … 1
 smile?:number;    // -0.4 (serious) … 1.2 (broad)
 brow?:number;     // -1 lowered … 1 raised
 browTilt?:number; // >0 inner ends raised (tender, longing)
 open?:number;     // mouth opening 0 … 1
 turn?:number;     // -1 … 1 three-quarter view
 wide?:number;     // 0 … 1 eyes opened wider (wonder)
}
type CharacterHeadProps={kind:CharacterKind;frame:number;seed:number;face?:FaceState};
const oscillate=(frame:number,rate:number,seed:number)=>Math.sin(frame*rate+seed);
const blinkAt=(frame:number,seed:number)=>{
 const phase=((frame+seed*37)%157+157)%157;
 return interpolate(phase,[67,70,73,76,80],[0,.7,1,.7,0],{
  extrapolateLeft:'clamp',extrapolateRight:'clamp'
 });
};

const HAIR={shadow:'#202b34',base:'#35404a',lit:'#58626a'};
const SKIN={base:'#eac49f',shadow:'#c39476',light:'#f6dfbc',blush:'#d99285'};

export const CharacterHairBack:React.FC<CharacterHeadProps>=({kind,frame,seed})=>{
 const drift=oscillate(frame,.009,seed+3)*1.5;
 if(kind==='adam'){
  return <g data-part="hair-back">
   <path d="M-27 -22C-33 -36.2 -24 -48.5 -4 -50.6C17 -53.5 32 -42 29 -26.2L25 -13L20 -21C8 -27.6 -9 -26.9 -22 -17Z" fill={HAIR.shadow}/>
   <path d="M-26 -29C-29 -39.8 -18 -48.5 -3 -49.2C12 -51.4 25 -45.6 28 -34.8" stroke={HAIR.base} strokeWidth="4" fill="none" opacity=".75"/>
  </g>;
 }
 return <g data-part="hair-back" transform={'rotate('+drift+' 0 -41)'}>
  {/* The rear curtains are *behind* the shoulders and never paint over the face or dress. */}
  <path d="M-31 -30.5C-37 -49.9 -18 -57.1 4 -55C28 -55 36 -41.3 35 -24
   C33 6 37 48 37 78Q29 92 18 87L12 20Q-1 12 -12 22
   L-19 86Q-31 93 -38 77C-36 42 -38 5 -31 -30.5Z" fill={HAIR.shadow}/>
  <path d="M-29 -30.5C-33 -47 -15 -55 2 -53.5C-16 -48.5 -26 -37 -25 -17
   Q-28 38 -29 75Q-23 83 -19 81L-15 15Z" fill={HAIR.base}/>
  <path d="M20 -47Q35 -40.6 31 -24Q29 31 34 77Q30 83 25 82L20 18Z" fill={HAIR.base}/>
  <path d="M-30 2C-28 24 -29 47 -26 68M29 -1C30 24 28 48 31 67" stroke={HAIR.lit} opacity=".28" strokeWidth="1.65" fill="none" strokeLinecap="round"/>
  <path d="M-34 55Q-35 73 -27 83Q-20 83 -19 78M33 56Q37 75 29 84Q24 87 19 82" stroke={HAIR.base} strokeWidth="2.5" opacity=".48" fill="none"/>
 </g>;
};

const AdamFringe:React.FC<{frame:number;seed:number}>=({frame,seed})=>{
 const lean=oscillate(frame,.013,seed)*.45;
 return <g data-part="hair-front">
  {/* Crown and hairline are a single coherent closed contour over the skull. */}
  <path d="M-28 -22C-31 -34.8 -27 -46.3 -11 -49.9C6 -55.7 25 -48.5 29 -37
   C32 -30.5 29 -23 27 -19L22 -26.2C18 -28.3 16 -29 13 -29C10 -29 7 -27.2 4 -26.2
   C-5 -25.4 -10 -28.3 -18 -24.7L-25 -19Z" fill={HAIR.shadow}/>
  <path d="M-26 -28.3C-27 -40.6 -15 -49.2 -1 -49.9C12 -52.1 23 -46.3 27 -37.7
   Q20 -40.6 13 -38.4C3 -39.1 -2 -33.4 -9 -32.6Q-20 -32.6 -26 -28.3Z" fill={HAIR.base}/>
  <g data-part="fringe-sweep" transform={'rotate('+lean+' -3 -39)'}>
   {/* Flowing tapered highlights echo the direction of the hair, never a pasted-on polygon. */}
   <path d="M-22 -31.2C-21 -39.1 -14 -44.2 -4 -46.3C-11 -41.3 -14 -36.2 -18 -32.6Q-21 -30.5 -22 -31.2Z" fill={HAIR.lit} opacity=".43"/>
   <path d="M-11 -40.6C0 -45.6 12 -43.4 19 -37.7C12 -39.8 6 -39.1 0 -36.2Q-7 -33.4 -10 -30.5Q-5 -36.2 -11 -40.6Z" fill={HAIR.base} opacity=".92"/>
   <path d="M8 -42C18 -42 24 -37 26 -30.5C22 -34.8 17 -37 11 -37.7Z" fill={HAIR.lit} opacity=".36"/>
   <path d="M-18 -31.2C-12 -37 -5 -38.4 2 -39.1M3 -40.6C11 -42 17 -39.8 21 -37" fill="none" stroke="#a0a4a0" strokeWidth="1.05" strokeLinecap="round" opacity=".32"/>
  </g>
  <path d="M-22 -27.6C-12 -30.5 -6 -31.9 1 -31.2M7 -29.8C14 -31.2 19 -31.2 24 -27.6" stroke={HAIR.base} strokeWidth="1.1" opacity=".55" fill="none"/>
  <g data-part="temples">
   <path d="M-27 -26.2Q-30 -20 -27 -11L-23 -9L-22 -23Z" fill={HAIR.shadow}/>
   <path d="M27 -24.7Q30 -20 26 -11L22 -10L23 -22Z" fill={HAIR.shadow}/>
  </g>
 </g>;
};

const EveFringe:React.FC<{frame:number;seed:number}>=({frame,seed})=>{
 const sway=oscillate(frame,.011,seed+2)*.55;
 return <g data-part="hair-front">
  {/* Soft offset part and a clean forehead arc. No large exposed scalp or V-shaped helmet. */}
  <path d="M-31 -20C-37 -37.7 -25 -52.1 -6 -55C13 -58.6 30 -48.5 33 -34.8
   Q36 -26.2 29 -14L23 -23C19 -26.2 13 -27.6 9 -27.6
   C4 -28.3 1 -31.2 -2 -34.1C-8 -29.8 -15 -25.4 -24 -22Z" fill={HAIR.shadow}/>
  <path d="M-29 -25.4C-32 -41.3 -18 -51.4 0 -52.1Q-14 -46.3 -18 -37.7
   Q-22 -29.8 -29 -25.4Z" fill={HAIR.base}/>
  <path d="M0 -52.1C18 -54.2 30 -44.2 31 -34.1Q29 -28.3 25 -24.7
   C17 -27.6 10 -29.8 7 -31.9Q3 -36.2 0 -52.1Z" fill={HAIR.base}/>
  <g data-part="fringe-sweep" transform={'rotate('+sway+' -7 -40)'}>
   <path d="M-9 -49.9C-20 -47 -26 -40.6 -27 -31.2C-23 -37.7 -18 -42 -11 -44.9Q-9 -47 -9 -49.9Z" fill={HAIR.lit} opacity=".36"/>
   <path d="M-5 -47C-8 -40.6 -14 -32.6 -24 -27.6C-16 -30.5 -10 -34.1 -6 -39.8Q-4 -44.2 -5 -47Z" fill={HAIR.base} opacity=".8"/>
   <path d="M5 -49.2C16 -46.3 24 -39.8 29 -31.2C24 -36.2 18 -40.6 11 -42.7Q8 -45.6 5 -49.2Z" fill={HAIR.lit} opacity=".33"/>
   <path d="M-19 -37.7C-16 -42 -11 -44.9 -6 -46.3M12 -44.2C18 -42 23 -38.4 26 -34.8" fill="none" stroke="#a0a1a2" strokeWidth="1.1" strokeLinecap="round" opacity=".29"/>
  </g>
  <path d="M-27 -23C-24 -29 -17 -32.6 -13 -34.8M23 -24C22 -29.8 18 -32.6 14 -35.5" stroke="#7b8082" strokeWidth="1.1" opacity=".36" fill="none"/>
 </g>;
};

function SideLocks({kind,frame,seed}:{kind:CharacterKind;frame:number;seed:number}) {
 const left=oscillate(frame,.011,seed+2)*1.05;
 const right=oscillate(frame,.012,seed+5)*1.15;
 return kind==='eve'?<>
  <g data-part="hair-side-lock-left" transform={'rotate('+left+' -26 -20)'}>
   <path d="M-28 -27Q-35 -12 -33 10Q-34 25 -28 39
    Q-21 46 -19 42Q-29 20 -26 8Q-25 -12 -22 -23Z" fill={HAIR.shadow}/>
   <path d="M-28 -16C-31 -4 -32 16 -28 29" fill="none" stroke={HAIR.lit} strokeWidth="1.7" opacity=".34" strokeLinecap="round"/>
  </g>
  <g data-part="hair-side-lock-right" transform={'rotate('+right+' 28 -20)'}>
   <path d="M28 -26Q36 -11 33 13Q35 28 28 40
    Q21 45 19 41Q29 19 26 8Q25 -12 22 -23Z" fill={HAIR.shadow}/>
   <path d="M28 -16C31 -4 32 14 28 27" fill="none" stroke={HAIR.lit} strokeWidth="1.7" opacity=".33" strokeLinecap="round"/>
  </g>
 </>:<>
  <g data-part="hair-side-lock-left"><path d="M-27 -19Q-29 -13 -26 -7L-22 -8L-23 -20Z" fill={HAIR.base}/></g>
  <g data-part="hair-side-lock-right"><path d="M27 -19Q29 -13 26 -7L22 -8L23 -20Z" fill={HAIR.base}/></g>
 </>;
}

function ExpressiveEye({side,kind,frame,seed,face}:{side:'left'|'right';kind:CharacterKind;frame:number;seed:number;face?:FaceState}) {
 const x=(side==='left'?-1:1)*(kind==='eve'?10.1:9.8);
 const blink=Math.max(blinkAt(frame,seed),face?.closed??0);
 const glance=oscillate(frame,.007,seed+1)*(face?.gazeX===undefined?1.1:.25)+(face?.gazeX??0)*1.7;
 const lookY=(face?.gazeY??0)*.9;
 const eyeScale=Math.max(.08,1-blink)*(1+(face?.wide??0)*.22);
 const feminine=kind==='eve';
 return <g data-part={side==='left'?'eye-left':'eye-right'} transform={'translate('+x+' 0)'}>
  <g data-part="eyelid" transform={'scale(1 '+eyeScale+')'}>
   <path d="M-4.8 0Q0 -5 4.8 0Q0 4.4 -4.8 0Z" fill="#f8eedd" stroke="#bd9075" strokeWidth=".55"/>
   <g data-part="pupils" transform={'translate('+glance+' '+lookY+')'}>
    <circle r="2.15" fill="#815f4d"/>
    <circle r="1.48" fill="#24343b"/>
    <circle cx="-.65" cy="-.8" r=".64" fill="#fffaf1"/>

   </g>
   <path d="M-4.8 0Q0 -5 4.8 0" stroke="#61514a" strokeWidth="1" fill="none" strokeLinecap="round"/>
  {feminine&&<path d={side==='left'?'M-3.8 -.8Q-4.8 -1.1 -5.4 -2.2':'M3.8 -.8Q4.8 -1.1 5.4 -2.2'} stroke="#5d4a46" strokeWidth="1.05" strokeLinecap="round"/>}
  </g>
  {blink>.74&&<path d="M-4.8 0Q0 1 4.8 0" stroke="#ad8270" strokeWidth="1.2" fill="none"/>}
 </g>;
}

export const CharacterHead:React.FC<CharacterHeadProps>=({kind,frame,seed,face})=>{
 const feminine=kind==='eve';
 const turn=face?.turn??0;
 const look=oscillate(frame,.006,seed+6)*.55+turn*4.6;
 const smile=face?.smile===undefined?.7+oscillate(frame,.008,seed+3)*.17:face.smile*3.6-2.3;
 const browFeel=oscillate(frame,.008,seed+3)*.35-(face?.brow??0)*2.4;
 const browTilt=(face?.browTilt??0)*9;
 const open=face?.open??0;
 return <g data-part="head-and-face" data-head-design={kind}>
  {kind==='adam'&&<CharacterHairBack kind={kind} frame={frame} seed={seed}/>}
  <g data-part="neck">
   <path d="M-10 19Q-10 27 -11 35Q0 41 12 35L10 19Z" fill={SKIN.base}/>
   <path d="M-9 23Q-5 31 8 31L12 35Q4 38 -4 36Z" fill={SKIN.shadow} opacity=".28"/>
  </g>
  <g data-part="ears">
   <g opacity={1-Math.min(1,Math.max(0,-turn)*2.2)}>
    <path d="M-23 -6Q-31 -7 -28 5Q-25 11 -21 7Z" fill={SKIN.shadow}/>
    <path d="M-25 -2Q-27 3 -23 5" stroke="#9f7565" strokeWidth="1.1" fill="none"/>
   </g>
   <g opacity={1-Math.min(1,Math.max(0,turn)*2.2)}>
    <path d="M23 -6Q31 -7 28 5Q25 11 21 7Z" fill={SKIN.shadow}/>
    <path d="M25 -2Q27 3 23 5" stroke="#9f7565" strokeWidth="1.1" fill="none"/>
   </g>
  </g>
  <g data-part="head">
   {/* Fully modeled skull, jaw and chin underneath an actual overhanging hairline. */}
   <path d={feminine?
    'M-21.8 -22C-22 -37 -13 -45 0 -45C14 -45 22 -36 21.8 -22C22 -15 24.5 -9 24.5 -3C24.5 3 22 10 18.6 14.5C16 18 12.8 21 9.3 23C5.6 25.2 2.4 25.7 0 25.7C-3.5 25.7 -6.4 24.7 -9.3 23C-13.6 20.6 -16.2 17.8 -18.6 14.5C-22.4 9.3 -24.5 3 -24.5 -3C-24.5 -10 -22 -15 -21.8 -22Z':
    'M-21.8 -21C-22 -36 -14 -45 0 -45C14 -45 22 -36 21.8 -21C22 -14 24 -7 24 0C24 6 22.2 11.3 19.4 15.5C16.7 19.5 13.4 22.5 10.1 24.6C6.8 26.7 3 27.6 0 27.6C-3.8 27.6 -7.4 26.3 -10.1 24.6C-14.2 22 -17 19.1 -19.4 15.5C-22.7 10.5 -24 5.8 -24 0C-24 -7 -22 -14 -21.8 -21Z'
   } fill={SKIN.base} stroke="#c49878" strokeWidth=".85"/>
   <path d="M-21 -15C-25 1 -21 14 -12 20C-19 12 -22 1 -21 -15Z" fill={SKIN.shadow} opacity=".15"/>
   <path d={feminine ? "M-20 -22Q-10 -26 -2 -33Q4 -27 12 -26" : "M-20 -23Q-13 -28 -4 -26Q4 -25 13 -28"} stroke={SKIN.shadow} strokeWidth="1.4" fill="none" opacity=".24"/>
   <path d={feminine?'M-22 9C-20 17 -10 22 -1 23':'M-23 9C-21 17 -13 21 -6 22'} fill="none" stroke={SKIN.shadow} opacity=".16" strokeWidth="1.6"/>
   <ellipse cx="-16.5" cy="10.3" rx={feminine?6.6:5.5} ry="3" fill={SKIN.blush} opacity={feminine?.12:.09}/>
   <ellipse cx="15.8" cy="9.8" rx={feminine?6.5:5.1} ry="3" fill={SKIN.blush} opacity={feminine?.11:.08}/>

  </g>
  <g data-part="eyebrow-left">
   <path d={feminine?'M-17 -12C-13 -14.3 -9 -14.1 -5.4 -11.4':'M-16 -11.6C-13 -15 -8 -15 -4.5 -12'} stroke="#634a42" strokeWidth={feminine?1.55:2.15} strokeLinecap="round" fill="none" transform={'translate('+turn*5+' '+(browFeel+(feminine?1.3:5.3))+') rotate('+(-browTilt)+' -11 -12.5)'}/>
  </g>
  <g data-part="eyebrow-right">
   <path d={feminine?'M5.5 -11.4C9.7 -14.2 14 -13.6 17 -11':'M4.5 -11.7C8 -14.7 13 -14.7 16 -12'} stroke="#634a42" strokeWidth={feminine?1.55:2.15} strokeLinecap="round" fill="none" transform={'translate('+turn*5+' '+(browFeel*(face?1:.6)+(feminine?1.3:5.3))+') rotate('+browTilt+' 11 -12.5)'}/>
  </g>
  <g data-part="eyes" transform={'translate('+look+' '+(feminine?-5.5:-2.1)+')'}>
   <ExpressiveEye side="left" kind={kind} frame={frame} seed={seed} face={face}/>
   <ExpressiveEye side="right" kind={kind} frame={frame} seed={seed} face={face}/>
  </g>
  <g data-part="nose" transform={'translate('+turn*6.4+' '+(feminine?-5:-2)+')'}>
   <path d={feminine?'M.2 3.5Q-1.3 7 -1.5 8.9C-2.9 9.2 -2.6 10 -.8 10Q1 10.7 3 9.2':'M.3 3.1Q-2.3 7.7 -2 9.3C-3.4 9.7 -2.8 10.4 -.7 10.3Q1 11 3.4 9.7'} stroke="#ac806a" strokeWidth={feminine?1.2:1.4} fill="none" strokeLinecap="round"/>
   <path d="M2 3.5L3 7" stroke={SKIN.light} strokeWidth="1.1" fill="none" opacity=".6"/>
  </g>
  <g data-part="mouth" transform={'translate('+turn*5.2+' '+(feminine?-2:.2)+')'}>
   {open>.06?<path d={'M-5.2 14.4Q0 '+(13.6+smile*.3)+' 5.2 14.2Q3.6 '+(16.4+open*7)+' 0 '+(16.6+open*7.4)+'Q-3.6 '+(16.4+open*7)+' -5.2 14.4Z'} fill="#5c2f33" stroke="#9c6e67" strokeWidth="1.2" strokeLinejoin="round"/>:null}
   {open>.06?null:<path d={feminine?'M-5.7 14.2Q-.1 '+(16.3+smile)+' 5.8 13.7':'M-5.8 14.6Q.1 '+(16.8+smile)+' 5.7 14.1'} stroke="#9c6e67" strokeWidth={feminine?1.65:1.9} fill="none" strokeLinecap="round"/>}
   <path d="M-3 18.6Q.1 19.8 3.2 18.3" stroke="#fff1d4" strokeWidth=".95" fill="none" opacity=".55"/>
  </g>
  {kind==='adam'?<AdamFringe frame={frame} seed={seed}/>:<EveFringe frame={frame} seed={seed}/>}
  <SideLocks kind={kind} frame={frame} seed={seed}/>
 </g>;
};

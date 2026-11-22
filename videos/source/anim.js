// Timeline-driven animation; window.render(t) draws the frame at time t (seconds).
const DUR = 10.0;
const NAVY=[17,56,91], RED=[216,35,48], WHITE=[223,232,239];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(c1,c2,t)=>`rgb(${c1.map((v,i)=>Math.round(lerp(v,c2[i],t))).join(',')})`;
const prog=(t,s,d)=>clamp((t-s)/d);
const easeOutExpo=x=>x>=1?1:1-Math.pow(2,-10*x);
const easeOutCubic=x=>1-Math.pow(1-x,3);
const easeInOutCubic=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const easeOutBack=(x,s=1.2)=>1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2);

const dates=[...document.querySelectorAll('.date')];
const lines=[...document.querySelectorAll('.line')];
const band=document.getElementById('band'), logo=document.getElementById('logo'), bg=document.getElementById('bg');
const FINAL_ROW=4;              // 25.11
// red sweep: position along rows
const SW_S=4.0, SW_D=2.9;
function sweepPos(t){
  const x=prog(t,SW_S,SW_D);
  if(x<=0) return -1.6;
  // decelerating travel with a small settle, like a selector locking in
  return lerp(-1.6, FINAL_ROW, easeOutBack(easeInOutCubic(x)*0.35+easeOutCubic(x)*0.65, 0.9));
}
function bbox(el){ if(!el._bb) el._bb=el.getBBox(); return el._bb; }

window.render=function(t){
  // background: slow push-in + drift
  const k=t/DUR;
  const sc=lerp(1.0,1.03,k), cx=CFG.W/2, cy=CFG.H/2;
  bg.setAttribute('transform',`translate(${lerp(-10,10,k)},${lerp(-6,6,k)}) translate(${cx},${cy}) scale(${sc}) translate(${-cx},${-cy})`);

  const p=sweepPos(t);
  const sweepOn=t>=SW_S;
  // text lines: rise into place, staggered
  lines.forEach((el,i)=>{
    const a=easeOutExpo(prog(t,0.35+i*0.2,1.0));
    const inner=el.firstElementChild;
    el.setAttribute('transform',`translate(0,${(1-a)*185})`);
    const row=+el.dataset.row;
    let r=sweepOn?clamp(1-Math.abs(p-row)/0.85):0;
    if(row===FINAL_ROW && prog(t,SW_S,SW_D)>=1) r=1;
    inner.setAttribute('fill',mix(WHITE,RED,r));
    // punch on landing
    if(row===FINAL_ROW) setPunch(inner,t);
  });
  // dates: slide in from left, staggered top to bottom
  dates.forEach((el,i)=>{
    const a=easeOutCubic(prog(t,1.75+i*0.09,0.8));
    const inner=el.firstElementChild;
    el.setAttribute('transform',`translate(${(1-a)*-90},0)`);
    el.setAttribute('opacity',a.toFixed(3));
    const row=+el.dataset.row;
    let r=sweepOn?clamp(1-Math.abs(p-row)/0.85):0;
    if(row===FINAL_ROW && prog(t,SW_S,SW_D)>=1) r=1;
    inner.setAttribute('fill',mix(NAVY,RED,r));
    if(row===FINAL_ROW) setPunch(inner,t);
  });
  // band slides up, logo fades & settles
  const b=easeOutExpo(prog(t,2.7,0.9));
  band.setAttribute('transform',`translate(0,${(1-b)*(CFG.H-CFG.bandTop)})`);
  const l=easeOutCubic(prog(t,3.15,0.8));
  logo.setAttribute('opacity',l.toFixed(3));
  logo.setAttribute('transform',`translate(0,${(1-l)*24})`);
};
const LAND=SW_S+SW_D*0.62;
function setPunch(inner,t){
  const x=prog(t,LAND,0.55);
  const s=1+0.06*Math.sin(Math.PI*x)*(1-x*0.3);
  const bb=bbox(inner), cx=bb.x+bb.width/2, cy=bb.y+bb.height/2;
  inner.setAttribute('transform',`translate(${cx},${cy}) scale(${s}) translate(${-cx},${-cy})`);
}
window.DUR=DUR;
render(DUR);

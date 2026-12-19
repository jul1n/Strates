const sub='₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎',sup='⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾';
const entity=document.createElement('textarea');
export function cleanTitle(value){
 let s=String(value??'');
 for(let i=0;i<3 && s.includes('&');i++){
  s=s.replace(/&(?:#\d{1,7}|#x[\da-f]{1,6}|[a-z][\da-z]{1,30});/gi,m=>{
   entity.innerHTML=m;return entity.value;
  });
 }
 return s.replace(/<(sub|sup)\b[^>]*>(.*?)<\/\1\s*>/gis,(_,kind,content)=>{
  const digits=kind.toLowerCase()==='sub'?sub:sup;
  return content.replace(/[0-9+\-=()]/g,c=>digits['0123456789+-=()'.indexOf(c)]);
 }).replace(/<\/?(?:br|p|div|li)\b[^>]*>/gi,' ').replace(/<\/?[a-z][^<>]*>/gi,'')
 .replace(/[\u200B\uFEFF\u00AD]/gu,'').replace(/\s+/gu,' ').trim();
}
export function landscape(root){
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let x=0,y=0,tx=0,ty=0,frame=0,w,h;
 const dots=Array.from({length:64},(_,i)=>[Math.sin(i*42)*.24+.77,Math.cos(i*13.4)*.43+.5,i]);
 function paint(ms=0){
  frame=0;if(root.hidden||document.hidden||!w)return;
  x+=(tx-x)*.075;y+=(ty-y)*.075;
  const time=reduce.matches?0:ms*.0006;
  ctx.clearRect(0,0,w,h);
  const cx=w*.78+x*9, cy=h*.42+y*9, radius=Math.min(w*.135,h*.31);
  const sun=ctx.createLinearGradient(cx,cy-radius,cx,cy+radius);
  sun.addColorStop(0,'#ffb250');sun.addColorStop(1,'#ed6450');
  ctx.fillStyle=sun;ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.fill();
  for(let i=0;i<4;i++){
   ctx.beginPath();ctx.ellipse(cx,cy,radius*(1.3+i*.42),radius*(.54+i*.2),-.4+i*.06+Math.sin(time)*.04,0,Math.PI*2);
   ctx.strokeStyle='#ac61434d';ctx.stroke();
  }
  for(const [a,b,i] of dots){
   const dx=a*w+Math.sin(time+i)*6,dy=b*h+Math.cos(time+i)*7;
   const mx=dx-(tx+1)*w/2,my=dy-(ty+1)*h/2;
   const force=Math.max(0,1-Math.hypot(mx,my)/110);
   ctx.beginPath();ctx.fillStyle=['#bc5738','#31796d','#e79837'][i%3];
   ctx.arc(dx+mx*force,dy+my*force,1+i%3*.65,0,Math.PI*2);ctx.fill();
  }
  ['#ecc799','#db8262','#83b5a2','#38847c','#185560'].forEach((fill,i)=>{
   const move=x*(i+1)*6;
   ctx.beginPath();ctx.moveTo(-2,h+4);
   for(let j=0;j<=w+6;j+=4){
    const t=(j+move)/w;
    const z=1.28-.84*t+i*.102+.105*Math.sin(t*12+i*1.7+time*.22)+.04*Math.sin(t*21-i*.83);
    ctx.lineTo(j,h*z+y*(i+1)*2);
   }
   ctx.lineTo(w+5,h+4);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  });
  if(!reduce.matches)frame=requestAnimationFrame(paint);
 }
 function start(){
  cancelAnimationFrame(frame);
  w=canvas.clientWidth;h=canvas.clientHeight;
  const scale=Math.min(devicePixelRatio,2);
  canvas.width=w*scale;canvas.height=h*scale;ctx.setTransform(scale,0,0,scale,0,0);paint();
 }
 root.querySelector('.welcome').onpointermove=e=>{
  if(reduce.matches)return;
  const r=canvas.getBoundingClientRect();tx=(e.clientX-r.left)/w*2-1;ty=(e.clientY-r.top)/h*2-1;
 };
 root.querySelector('.welcome').onpointerleave=()=>{tx=ty=0;};
 new ResizeObserver(start).observe(canvas);
 document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);
}

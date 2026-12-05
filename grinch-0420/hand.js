'use strict';
// All points are measured in the character's local coordinates. The same
// contact point drives the fingers and the coin throughout each lift.
const grabHand=(()=>{
 const layer=document.createElement('canvas');
 layer.id='grinch-hand';layer.width=420;layer.height=320;
 Object.assign(layer.style,{position:'absolute',left:'-70px',top:'0',width:'210px',height:'160px',pointerEvents:'none'});
 layer.hidden=true;document.querySelector('#actor .figure').append(layer);
 const ctx=layer.getContext('2d'),coin=new Image();coin.src='coin.png';
 const bag=document.querySelector('#actor .sack');
 const mix=(a,b,t)=>a+(b-a)*t;
 const progress=(p,a,b)=>{const t=Math.min(1,Math.max(0,(p-a)/(b-a)));return t*t*(3-2*t)};
 function strand(path,width,colors){
   ctx.lineCap='round';ctx.lineJoin='round';
   for(const [i,c] of colors.entries()){
     ctx.save();ctx.translate(0,-i*.34);ctx.strokeStyle=c;ctx.lineWidth=Math.max(.6,width-1.6*i);ctx.stroke(path);ctx.restore();
   }
 }
 function limb(x,y){
   const sx=40,sy=69,wx=x+7,wy=y-2,dx=wx-sx,dy=wy-sy;
   const len=Math.max(1,Math.hypot(dx,dy)),bend=Math.min(22,Math.sqrt(Math.max(0,36*36-len*len/4)));
   const ex=(sx+wx)/2+dy/len*bend,ey=(sy+wy)/2-dx/len*bend;
   const path=new Path2D();path.moveTo(sx,sy);path.quadraticCurveTo(sx-4,sy+4,ex,ey);path.quadraticCurveTo(ex-3,ey+1,wx,wy);
   strand(path,8,['#536a17','#7c9e27','#a1bd31','#b0c941']);
   // Fine tapered tufts follow the forearm rather than staying on the screen.
   for(let i=1;i<14;i++){
     const f=i/15,px=mix(ex,wx,f),py=mix(ey,wy,f);
     const hair=new Path2D();hair.moveTo(px,py+2);hair.quadraticCurveTo(px+2,py+4,px+3,py+4.5+Math.sin(i)*.9);
     strand(hair,1.1,['#9caf36']);
   }
 }
 function finger(x,y,a,b,c,width){
   const p=new Path2D();p.moveTo(x+a[0],y+a[1]);p.quadraticCurveTo(x+b[0],y+b[1],x+c[0],y+c[1]);
   strand(p,width,['#536820','#9ab536','#c0d34c']);
   const tip=new Path2D();tip.moveTo(x+c[0],y+c[1]);tip.lineTo(x+c[0]+.9,y+c[1]-.8);
   strand(tip,.9,['#c4d858']);
 }
 function hands(t,targetY){
   const reach=progress(t,.04,.32),lift=progress(t,.43,.76),open=progress(t,.75,.86),rest=progress(t,.86,1);
   const squeeze=progress(t,.31,.42)*(1-open);
   const tx=-17.8,ty=targetY;
   // A tucked wrist, an open reach, a lifted arc, then an open release at the rim.
   let cx=mix(23,tx,reach);let cy=mix(79,ty,reach);
   cx=mix(cx,51,lift);cy=mix(cy,78,lift)-25*Math.sin(lift*Math.PI);
   cx=mix(cx,23,rest);cy=mix(cy,79,rest);
   const hx=cx+9,hy=cy-2;
   limb(hx,hy);
   ctx.fillStyle='#98b332';ctx.beginPath();ctx.ellipse(hx+2,hy,6.3,4.5,-.25,0,2*Math.PI);ctx.fill();
   finger(hx,hy,[2,1],[-5,8],[-9+squeeze*3,9-squeeze*6],2.9);
   finger(hx,hy,[1,0],[-7,5],[-13+squeeze*5,5-squeeze*2],3);
   if(t>.14&&t<.95){
     const coinX=t<.38?tx:cx, coinY=t<.38?ty:cy+10*open;
     ctx.save();ctx.globalAlpha*=progress(t,.14,.27)*(1-progress(t,.81,.94));
     const size=18-5*open;
     ctx.translate(coinX,coinY);ctx.rotate(.20*Math.sin(lift*Math.PI));ctx.shadowColor='#f6de7b';ctx.shadowBlur=3;
     if(coin.complete&&coin.naturalWidth)ctx.drawImage(coin,-size/2,-size/2,size,size);
     ctx.restore();
   }
   // Thumb and index are on top of the rim of the coin at maximum grip.
   finger(hx,hy,[-1,-2],[-8,-12+squeeze*4],[-16+squeeze*7,-9+squeeze*6],3.7);
   finger(hx,hy,[4,1],[-1,12-squeeze*3],[-10+squeeze*3,11-squeeze*6],3.9);
   return open;
 }
 function draw(p,targetY){
   layer.hidden=false;ctx.setTransform(2,0,0,2,140,0);ctx.clearRect(-70,0,210,160);
   ctx.save();ctx.globalAlpha=progress(p,0,.07)*(1-progress(p,.95,1));
   const second=p>=.51,local=second?(p-.51)/.49:p/.51;
   const release=hands(local,targetY);
   ctx.restore();
   bag.style.transform='scale('+(1+.085*Math.sin(release*Math.PI))+','+(1-.06*Math.sin(release*Math.PI))+')';
   return (Number(second)+progress(local,.32,.84))/2;
 }
 function hide(){layer.hidden=true;bag.style.transform=''}
 return {draw,hide};
})();

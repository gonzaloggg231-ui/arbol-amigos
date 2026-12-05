'use strict';
const byId=id=>document.getElementById(id);
const screen=byId('device'),scroll=byId('scroll'),content=byId('content'),actor=byId('actor'),shadow=byId('shadow');
const initialBalance=447, format=n=>n.toLocaleString('en-US');
const rows=layout.rows.map(({amount,y})=>({amount,y,remaining:amount,taken:false}));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let balance=initialBalance,page='home',origin='home',session=0,busy=false;
let position={x:1041,y:372};
function resize(){
 const scale=Math.min(innerWidth/1133,innerHeight/744);
 screen.style.left=(innerWidth-1133*scale)/2+'px';screen.style.top=(innerHeight-744*scale)/2+'px';
 screen.style.transformOrigin='0 0';screen.style.transform='scale('+scale+')';
}
addEventListener('resize',resize);resize();
function announce(message){byId('announce').textContent=message}
function showPage(name){
 if(typeof cancelMovement==='function')cancelMovement();
 page=name; if(typeof syncMarketPage==='function')syncMarketPage(name);
 for(const key of ['launcher','home','avatar','shop'])byId(key).hidden=key!==name;
 if(name==='avatar'&&typeof queueTurnPaint==='function')queueTurnPaint();
}
function digits(node,value){
 const str=format(value);
 if(node.dataset.value===str)return;
 node.dataset.value=str;node.textContent=str;
}
function wallet(value){
 for(const id of ['avatarWallet','shopWallet']){
   const tag=byId(id),pill=tag.querySelector('.personal');
   tag.dataset.amount=value;pill.hidden=false;digits(pill.querySelector('b'),value);
   tag.setAttribute('aria-label',(id==='avatarWallet'?'Open Robux shop, balance ':'Balance ')+value+' Robux');
 }
}
function rowAmount(row,n){
 digits(row.label,n);row.label.hidden=n===row.amount;
 row.button.disabled=row.remaining===0;
 row.button.setAttribute('aria-label',format(n)+' Robux package'+(row.button.disabled?', empty':', send the Grinch'));
}
content.style.height=layout.panelHeight+'px';
rows.forEach((row,i)=>{
 const btn=document.createElement('button'),label=document.createElement('span');
 btn.type='button';btn.className='package';btn.style.top=(row.y-28)+'px';label.className='amount';btn.append(label);content.append(btn);
 row.button=btn;row.label=label;rowAmount(row,row.amount);
 btn.onclick=()=>raid(i);
});
function placeActor(x,y,tilt=0){
 position={x,y};
 actor.style.transform='translate('+(x-52)+'px,'+(y-126)+'px) rotate('+tilt+'deg)';
 shadow.style.transform='translate('+(x-31)+'px,'+Math.min(740,y-3)+'px)';
}
const ease=t=>t*t*(3-2*t);
function animate(duration,stamp,draw){
 return new Promise(resolve=>{
   const start=performance.now();
   function frame(now){
     if(session!==stamp||page!=='shop'){resolve(false);return}
     const p=Math.min(1,(now-start)/duration);
     draw(p);
     if(p<1)requestAnimationFrame(frame);else resolve(true);
   }
   requestAnimationFrame(frame);
 });
}
function makeCoins(count){
 return Array.from({length:count},()=>{const img=new Image();img.src='coin.png';img.className='loot';img.alt='';byId('fx').append(img);return img});
}
function flyCoins(coins,p,start,end){
 coins.forEach((coin,i)=>{
   const u=Math.max(0,Math.min(1,(p-i*.075)/.53));
   coin.hidden=u<=0||u>=1;
   const x=start.x+(end.x-start.x)*u+Math.sin(Math.PI*u)*(i-2)*5;
   const y=start.y+(end.y-start.y)*u-Math.sin(Math.PI*u)*(22+i*5);
   coin.style.transform='translate('+(x-9)+'px,'+(y-9)+'px) rotate('+(u*160)+'deg) scale('+(1-.26*u)+')';
 });
}
async function raid(index,fromDrop=false){
 if(page!=='shop'||busy||rows[index].remaining<=0)return;
 const row=rows[index],stamp=session,startingAmount=row.remaining;
 busy=true;byId('haul').textContent='';
 row.button.classList.add('picked');
 // The packages and personal balance belong exclusively to this local scene.
 const take=Math.min(startingAmount,250,Math.max(10,Math.round(row.amount*.02/5)*5));
 if(!fromDrop){
   if(row.y-scroll.scrollTop>700)scroll.scrollTop=row.y-660;
   if(row.y-scroll.scrollTop<195)scroll.scrollTop=row.y-195;
   placeActor(293,row.y-scroll.scrollTop-16);
 }
 const coins=makeCoins(6);coins.forEach(c=>c.hidden=true);
 try{
   if(!await animate(reduced.matches?1450:2250,stamp,p=>{
     const targetY=126+(row.y-scroll.scrollTop)-position.y;
     const gathered=Math.round(take*grabHand.draw(p,Math.max(45,Math.min(143,targetY))));
     rowAmount(row,startingAmount-gathered);byId('haul').textContent=gathered?'+'+gathered:'';
   }))return;
   grabHand.hide();
   const previous=balance;
   const basket={x:position.x,y:position.y-47},pill=byId('shopWallet');
   if(!await animate(reduced.matches?160:560,stamp,p=>{
     wallet(previous+Math.round(take*ease(p)));
     flyCoins(coins,p,basket,{x:pill.offsetLeft+32,y:pill.offsetTop+30});
   }))return;
   balance=previous+take;row.remaining=startingAmount-take;row.taken=true;rowAmount(row,row.remaining);wallet(balance);
   byId('haul').textContent='';byId('shopWallet').classList.remove('credit');void byId('shopWallet').offsetWidth;byId('shopWallet').classList.add('credit');
   announce('The Grinch took '+take+' Robux. Demo balance '+balance+'.');
 }finally{
   coins.forEach(c=>c.remove());
   if(session===stamp){
     busy=false;row.button.classList.remove('picked');
   }
 }
}
function enterShop(){
 if(page==='shop')return;
 origin=page;session++;busy=false;showPage('shop');scroll.scrollTop=0;wallet(balance);
 placeActor(position.x,position.y);
 announce('Drag the Grinch onto a package, or tap a package to place him there.');
}
function leaveShop(){
 if(page!=='shop')return;
 session++;grabHand.hide();busy=false;
 rows.forEach(row=>{row.button.classList.remove('picked');rowAmount(row,row.remaining)});
 wallet(balance);byId('haul').textContent='';byId('fx').querySelectorAll('.loot').forEach(c=>c.remove());
 showPage(origin);byId(origin==='avatar'?'avatarWallet':'homeShop').focus({preventScroll:true});
}
byId('avatarWallet').onclick=byId('homeShop').onclick=enterShop;
byId('closeShop').onclick=leaveShop;byId('avatarHome').onclick=()=>showPage('home');byId('openAvatar').onclick=()=>showPage('avatar');
document.addEventListener('keydown',e=>{if(e.key==='Escape')leaveShop()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function launchRoblox(){
 const button=byId('launch');
 if(button.disabled||page!=='launcher')return;
 button.disabled=true;
 const movie=document.createElement('video');
 movie.className='roblox-entry';
 movie.muted=true;movie.playsInline=true;movie.disablePictureInPicture=true;
 movie.setAttribute('aria-label','Roblox');
 const launcher=byId('launcher');
 launcher.append(movie);
 let timer;
 function openHome(){
   clearTimeout(timer);
   movie.onended=null;movie.onerror=null;
   movie.pause();
   launcher.querySelector('.roblox-entry')?.remove();
   showPage('home');
   button.disabled=false;
 }
 function showWordmark(){
   if(!movie.isConnected)return;
   clearTimeout(timer);
   const logo=new Image();
   logo.className='roblox-entry';logo.alt='Roblox';logo.src='roblox-wordmark.png';
   movie.onended=null;movie.onerror=null;movie.pause();
   movie.replaceWith(logo);
   timer=setTimeout(openHome,950);
 }
 movie.onended=openHome;movie.onerror=showWordmark;
 timer=setTimeout(showWordmark,6500);
 movie.src='roblox-entry.mp4';
 movie.play().catch(showWordmark);
}
byId('launch').onclick=launchRoblox;wallet(balance);showPage('launcher');

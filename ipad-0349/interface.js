'use strict';
const el=id=>document.getElementById(id);
const main=document.querySelector('main');
function fit(){main.style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/360,innerHeight/548)+')'}
addEventListener('resize',fit);fit();
const reward=Math.random()<.5?500:800, placed=new Set(), owned=new Set();
let balance=57, claimed=false, chosen=null, selected=null, gesture=null, balanceAnimation=0, onConfirm=null;
const products=[
 ['[ORIGINAL] GTA',55],['Messi 2026 Home',65],['White Blue Gaming',200],['Jamal Brazil Groove',55],['My Life Is A Party',55],
 ['Passinho do Jamal',55],['Red Spiderman',55],['Red Ruffle Skirt',65],['Mini Cely',55],['Itachi Akatsuki Cloak',115]
];
function money(node,n){
 const img=new Image();img.src='currency-native.png';img.className='coin';img.alt='Robux';
 node.replaceChildren(img,document.createTextNode(String(n)));
}
function showBalance(value){el('balance').hidden=value===57;money(el('balance'),value)}
let rewardAnimation=0;
function closeDialog(){cancelAnimationFrame(rewardAnimation);el('shade').hidden=true;onConfirm=null}
function dialog(type,title,message,amount,label,action){
 const panel=document.querySelector('article');panel.className=type;
 el('title').textContent=title;el('message').textContent=message;el('amount').hidden=amount==null;
 if(amount!=null)money(el('amount'),amount);
 el('thumb').hidden=!type.startsWith('purchase');
 if(!el('thumb').hidden){
   const col=selected%5,row=Math.floor(selected/5);
   el('thumb').style.backgroundImage='url(shop.png)';
   el('thumb').style.backgroundPosition=(-3.5-col*35.2)+'px '+(-113-row*56)+'px';
 }
 el('ok').textContent=label;onConfirm=action;el('shade').hidden=false;
}
el('ok').onclick=()=>{const action=onConfirm;closeDialog();action?.()};
el('close').onclick=closeDialog;
const motion=Object.fromEntries(['rest','start','dance'].map(key=>[key,el('motion-'+key)]));
let activeMotion=null,motionRequest=0;
function stopMotion(){
 motionRequest++;activeMotion=null;
 for(const video of Object.values(motion)){video.pause();video.classList.remove('live')}
}
function playMotion(key){
 if(el('shop').hidden || activeMotion===key)return;
 const token=++motionRequest,video=motion[key];activeMotion=key;
 video.currentTime=0;
 video.play().then(()=>{
   if(token!==motionRequest)return;
   function reveal(){
     if(token!==motionRequest)return;
     for(const clip of Object.values(motion)){clip.classList.toggle('live',clip===video);if(clip!==video)clip.pause()}
   }
   if(video.readyState>=2)reveal();else video.addEventListener('loadeddata',reveal,{once:true});
 }).catch(()=>{if(token===motionRequest)activeMotion=null});
}
motion.start.onended=()=>{if(activeMotion==='start')playMotion('dance')};
function previewSelection(){
 if(selected===3){if(activeMotion!=='dance'&&activeMotion!=='start')playMotion('start')}else playMotion('rest');
}
addEventListener('pagehide',stopMotion);
function page(shop){
 el('shop').hidden=!shop;el('home').hidden=shop;
 if(shop)previewSelection();else stopMotion();
 if(shop&&placed.size===3&&!claimed)offerReward();
}
el('homeLink').onclick=()=>page(false);el('shopLink').onclick=()=>page(true);
function announceGift(){
 dialog('notice','Gift unlocked!','Open your avatar to see your gift.',null,'Go to avatar',()=>page(true));
}
function offerReward(){
 dialog('reward','Thanks for adding your friends!','For adding your 3 friends',1,'Accept',()=>{
   if(claimed)return;claimed=true;
   const from=balance;balance+=reward;page(true);
   const start=performance.now();
   function tick(t){const p=Math.min(1,Math.max(0,(t-start)/750));showBalance(Math.round(from+reward*(1-(1-p)**2)));if(p<1)balanceAnimation=requestAnimationFrame(tick)}
   balanceAnimation=requestAnimationFrame(tick);
 });
 const value=el('amount').lastChild, started=performance.now();
 function countReward(t){
   const p=Math.min(1,Math.max(0,(t-started)/850));
   value.nodeValue=String(1+Math.floor((reward-1)*(1-(1-p)**2)));
   if(p<1)rewardAnimation=requestAnimationFrame(countReward);
 }
 rewardAnimation=requestAnimationFrame(countReward);
}
function openTree(){el('tree').hidden=false}
el('mini').onclick=()=>{if(placed.size===3&&!claimed){announceGift();return}el('tree').hidden=!el('tree').hidden};
function portrait(node,friend){
 node.style.backgroundImage='url('+friend.dataset.image+'.png)';
 node.style.backgroundPosition=(17.5-Number(friend.dataset.cx))+'px -80px';
}
function place(friend,slot){
 if(!friend||!slot||placed.has(friend)||slot.dataset.filled)return;
 portrait(slot,friend);slot.dataset.filled='yes';slot.textContent='';slot.setAttribute('aria-label',friend.getAttribute('aria-label'));
 placed.add(friend);chosen=null;if(placed.size===3&&!claimed)announceGift();
}
[[38,28],[61,52],[27,67]].forEach(([x,y],i)=>{
 const slot=document.createElement('button');slot.className='slot';slot.style.left=x+'%';slot.style.top=y+'%';slot.textContent='+';
 slot.setAttribute('aria-label','Tree space '+(i+1));slot.onclick=()=>place(chosen,slot);el('tree').append(slot);
});
function cleanup(){
 gesture=null;el('dragFace')?.remove();document.querySelector('.slot.over')?.classList.remove('over');
}
function targetAt(x,y){
 const target=document.elementFromPoint(x,y);
 if(!target?.closest('#tree'))return null;
 return target.closest('.slot')||document.querySelector('.slot:not([data-filled])');
}
function friendButton(image,cx,left,right){
 const button=document.createElement('button');button.dataset.image=image;button.dataset.cx=cx;
 button.setAttribute('aria-label','Friend '+(el('friends').children.length));button.style.width=(right-left)+'px';
 button.style.backgroundImage='url('+image+'.png)';button.style.backgroundPosition=(-left)+'px -72px';
 button.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   button.setPointerCapture(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,offset:el('friends').scrollLeft,mode:null};
 };
 button.onpointermove=e=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
   if(!gesture.mode&&Math.hypot(dx,dy)<6)return;
   gesture.mode ||= Math.abs(dx)>Math.abs(dy)?'scroll':'drag';
   const rect=main.getBoundingClientRect(),scale=rect.width/360;
   if(gesture.mode==='scroll'){el('friends').scrollLeft=gesture.offset-dx/scale;return}
   openTree();let face=el('dragFace');
   if(!face){face=document.createElement('div');face.id='dragFace';portrait(face,button);main.append(face)}
   face.style.left=(e.clientX-rect.left)/scale+'px';face.style.top=(e.clientY-rect.top)/scale+'px';
   document.querySelector('.slot.over')?.classList.remove('over');targetAt(e.clientX,e.clientY)?.classList.add('over');
 };
 button.onpointerup=e=>{
   if(!gesture||gesture.id!==e.pointerId)return;const mode=gesture.mode;cleanup();
   if(mode==='scroll')return;chosen=button;openTree();if(mode==='drag')place(button,targetAt(e.clientX,e.clientY));
 };
 button.onpointercancel=button.onlostpointercapture=cleanup;
 button.onclick=e=>{if(e.detail===0){chosen=button;openTree()}};
 el('friends').append(button);
}
const leading=document.createElement('div');leading.className='friend-piece';leading.style.cssText='width:59px;background-image:url(home.png);background-position:0 -72px';el('friends').append(leading);
[83,131,179,227,275,323].forEach((cx,i)=>friendButton('home',cx,59+i*48,107+i*48));
[83,131,179,227,275,323].forEach((cx,i)=>friendButton('more',cx,59+i*48,107+i*48));
el('friends').onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();el('friends').scrollLeft+=e.deltaY}};
function refreshPurchase(){
 const bar=el('bar');bar.hidden=selected===null;el('catalog').style.bottom=bar.hidden?'38px':'68px';
 if(bar.hidden)return;const [name,price]=products[selected],button=el('buy');
 const equipped=owned.has(selected),native=!equipped&&price===55;
 button.classList.toggle('changed',!native);button.replaceChildren();
 if(equipped)button.textContent='Equipped';else if(!native)money(button,price);
 button.setAttribute('aria-label',equipped?'Equipped':'Buy '+name+' for '+price+' Robux');
}
function select(id){
 selected=id;document.querySelectorAll('.card').forEach((card,i)=>card.classList.toggle('current',id===i));
 previewSelection();refreshPurchase();
}
products.forEach(([name],i)=>{
 const card=document.createElement('button');card.className='card';card.setAttribute('aria-label',name);
 const row=Math.floor(i/5),col=i%5;
 card.style.backgroundImage='url('+(i===3?'browse':'shop')+'.png)';
 card.style.backgroundPosition=(-72*col)+'px '+(-(i===3?359:223+112*row))+'px';
 card.onclick=()=>select(i);el('grid').append(card);
});
const groups=[
 ['All',0,23,products.map((_,i)=>i)],['Avatars',23,60,[8]],['Backgrounds',60,118,[2]],['Body',118,149,[8]],['Clothing',149,191,[1,7]],['Accessories',191,246,[0,6,9]],['Animations',246,299,[3,4,5]],['Makeup',299,337,[]]
];
groups.forEach(([name,x,end,ids])=>{
 const btn=document.createElement('button');btn.style.left=x+'px';btn.style.width=(end-x)+'px';btn.setAttribute('aria-label',name);
 btn.onclick=()=>{
   const all=name==='All';el('categories').classList.toggle('filtered',!all);
   el('categories').querySelector('.active')?.classList.remove('active');btn.classList.add('active');
   el('promo').hidden=el('tail').hidden=!all;el('catalog').scrollTop=0;
   [...el('grid').children].forEach((card,i)=>card.hidden=!ids.includes(i));
 };el('categories').append(btn);
});
function buy(){
 if(selected===null||owned.has(selected))return;const [name,price]=products[selected];
 dialog(selected===3?'purchase exact':'purchase','Buy item',name,price,'Buy',()=>{
   if(balance<price){dialog('notice','Insufficient balance','Complete the tree to unlock your gift.',null,'Close');return}
   cancelAnimationFrame(balanceAnimation);balance-=price;owned.add(selected);showBalance(balance);refreshPurchase();
 });
}
el('buy').onclick=el('barDetails').onclick=buy;addEventListener('blur',cleanup);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!el('shade').hidden)closeDialog()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});fit();

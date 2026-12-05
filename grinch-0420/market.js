'use strict';
const products={
 emote:{name:'low cortisol pookie bear',price:50,discount:5,x:78},
 room:{name:'Christmas Gaming Room Red Background Snowy Gamer',price:180,discount:20,x:497}
};
const owned=new Set(),selected=new Set();
let wornRoom=false,dialogItem=null,wearAfter=true,saveAvatar=true,toastTimer=0;
const saveChoice=document.createElement('label');
saveChoice.className='save-choice';saveChoice.hidden=true;
const saveCheck=document.createElement('input');saveCheck.type='checkbox';saveCheck.checked=true;
saveCheck.onchange=()=>{saveAvatar=saveCheck.checked};
saveChoice.append(saveCheck,' Save avatar after purchase');byId('saveOptions').after(saveChoice);
const preview=byId('danceView'),actionBar=byId('actionBar');
function updateDance(){
 const facingFront=Math.round(yaw/360*frameCount)%frameCount===0;
 preview.hidden=page!=='avatar'||!facingFront||Boolean(avatarDrag);
 if(preview.hidden)return;
 const action=selected.has('emote')?'dance':'idle';
 const scene=action+(activeRoom()?'-room':'');
 if(preview.dataset.scene===scene)return;
 preview.dataset.scene=scene;
 preview.src=scene+'-loop.webp';
}
const checkout=byId('checkout'),shade=byId('purchaseShade');
const activeRoom=()=>selected.has('room')||wornRoom;
const due=()=>[...selected].reduce((sum,id)=>sum+(owned.has(id)?0:products[id].price),0);
const cardButtons={};
function clearSavings(){document.querySelectorAll('.savings-note').forEach(n=>n.remove())}
function toggleSavings(anchor,amount){
 const wasOpen=!!anchor.parentElement.querySelector('.savings-note');
 clearSavings();anchor.setAttribute('aria-expanded',String(!wasOpen));
 if(wasOpen)return;
 const note=document.createElement('div');note.className='savings-note';
 note.textContent='Saving '+amount+' Robux with Plus';anchor.parentElement.append(note);
}
function toast(asset,message){
 const tag=byId('marketToast');clearTimeout(toastTimer);
 tag.querySelector('strong').textContent=message;
 tag.querySelector('small').hidden=asset!=='toast-save';tag.hidden=false;announce(message);
 toastTimer=setTimeout(()=>{tag.hidden=true},1550);
}
function syncMarketPage(name){
 if(name!=='avatar'){updateDance();return}
 renderMarket();
}
function renderMarket(){
 for(const [id,{card,details}] of Object.entries(cardButtons)){
   const on=selected.has(id);card.setAttribute('aria-pressed',String(on));
   card.style.backgroundImage=on?'url('+id+'-selected.png)':'none';details.hidden=!on;
 }
 const room=activeRoom();
 const backdrop=byId('marketStage');
 backdrop.hidden=!room;
 if(room){backdrop.style.backgroundImage=wornRoom?'url(room-stage.png)':'url(room-try.png)';backdrop.style.height=wornRoom?'719px':'647px'}
 resumeEmote();updateDance();
 actionBar.hidden=!selected.size;
 const mode=selected.size>1?'cart':selected.size&&!due()?'owned':[...selected][0];
 if(mode){
   actionBar.dataset.mode=mode;actionBar.style.backgroundImage='url(bar-'+mode+'.png)';
   byId('marketAction').setAttribute('aria-label',mode==='cart'?'View checkout':mode==='owned'?'Manage in Customize':'Buy for '+due()+' Robux');
   byId('marketMore').hidden=mode==='owned';byId('marketMore').setAttribute('aria-label',mode==='cart'?'Clear selection':'Item details');
 }
}
function toggleItem(id){
 if(page!=='avatar'||!shade.hidden||!checkout.hidden)return;
 if(selected.has(id))selected.delete(id);else selected.add(id);
 renderMarket();queueTurnPaint();
}
for(const [id,p] of Object.entries(products)){
 const card=document.createElement('button'),details=document.createElement('button');
 card.id='pick-'+id;card.setAttribute('aria-label','Try '+p.name);
 Object.assign(card.style,{left:p.x+'px',top:'411px',width:'129px',height:'129px'});
 details.className='details';details.hidden=true;details.setAttribute('aria-label','Details for '+p.name);
 Object.assign(details.style,{left:p.x+2+'px',top:'513px',width:'125px'});
 card.onclick=()=>toggleItem(id);
 details.onclick=()=>owned.has(id)?openCloset():openBuy(id);
 byId('itemCards').append(card,details);cardButtons[id]={card,details};
}
function openBuy(id){
 if(!id||owned.has(id)||page!=='avatar')return;
 clearTimeout(toastTimer);byId('marketToast').hidden=true;
 dialogItem=id;wearAfter=true;clearSavings();
 const panel=byId('purchasePanel');panel.className=id;
 panel.setAttribute('aria-label','Buy '+products[id].name+' for '+products[id].price+' Robux');
 byId('wear').hidden=id!=='room';byId('wear').setAttribute('aria-checked','true');
 byId('saving').setAttribute('aria-expanded','false');shade.hidden=false;
 for(const node of shade.parentElement.children)if(node!==shade)node.inert=true;
 byId('purchaseBuy').focus({preventScroll:true});
}
function closeBuy(){
 shade.hidden=true;dialogItem=null;clearSavings();
 byId('purchasePanel').querySelector('.funds-note')?.remove();
 for(const node of shade.parentElement.children)node.inert=false;
 byId('marketAction').focus({preventScroll:true});
}
function purchase(ids,equipRoom){
 const unpaid=ids.filter(id=>!owned.has(id));
 const price=unpaid.reduce((n,id)=>n+products[id].price,0);
 if(price>balance){
   const host=shade.hidden?byId('checkoutFoot'):byId('purchasePanel');
   let msg=host.querySelector('.funds-note');
   if(!msg){msg=document.createElement('span');msg.className='funds-note';host.append(msg)}
   msg.textContent='Not enough Robux';announce(msg.textContent);return false;
 }
 balance-=price;
 for(const id of unpaid)owned.add(id);
 if(unpaid.includes('room'))wornRoom=equipRoom;
 wallet(balance);return true;
}
byId('purchaseBuy').onclick=()=>{
 if(!dialogItem||shade.hidden)return;
 const id=dialogItem;
 if(!purchase([id],wearAfter))return;
 if(id==='room'&&!wearAfter)selected.delete(id);
 closeBuy();renderMarket();toast('toast-buy','Purchased!');
};
byId('purchaseClose').onclick=closeBuy;
byId('wear').onclick=()=>{wearAfter=!wearAfter;byId('wear').setAttribute('aria-checked',String(wearAfter))};
byId('saving').onclick=()=>toggleSavings(byId('saving'),products[dialogItem].discount);
function drawCheckout(){
 const lines=byId('checkoutLines');lines.replaceChildren();
 for(const id of ['room','emote'].filter(id=>selected.has(id))){
   const row=document.createElement('div');row.className='checkout-row '+id;
   if((id==='emote'&&!owned.has(id))||(id==='room'&&owned.has(id))){
     const price=document.createElement('span');price.className='line-price';
     price.textContent=owned.has(id)?'Owned':products[id].price+' Robux';row.append(price);
   }
   const remove=document.createElement('button');remove.className='hit';remove.setAttribute('aria-label','Remove '+products[id].name);
   remove.onclick=()=>{selected.delete(id);renderMarket();if(selected.size)drawCheckout();else closeCheckout()};
   row.append(remove);lines.append(row);
 }
 const amount=due(),total=byId('total');total.replaceChildren();
 const saving=[...selected].reduce((sum,id)=>sum+(owned.has(id)?0:products[id].discount),0);
 byId('checkoutSaving').textContent=saving===20?'':'Saving '+saving+' Robux with Plus';
 if(selected.size!==2||amount!==180){
   const n=document.createElement('span'),val=document.createElement('span');n.textContent='Total ('+selected.size+(selected.size===1?' item)':' items)');val.textContent=amount+' Robux';total.append(n,val);
 }
 byId('checkoutBuy').setAttribute('aria-label','Confirm purchase for '+amount+' Robux');
}
function closeCheckout(){
 checkout.hidden=true;clearSavings();saveChoice.hidden=true;byId('saveOptions').setAttribute('aria-expanded','false');
 checkout.querySelector('.funds-note')?.remove();renderMarket();
}
byId('checkoutBack').onclick=closeCheckout;
byId('checkoutSaving').onclick=()=>toggleSavings(byId('checkoutSaving'),[...selected].reduce((n,id)=>n+(owned.has(id)?0:products[id].discount),0));
byId('saveOptions').onclick=()=>{
 const button=byId('saveOptions');
 saveChoice.hidden=!saveChoice.hidden;button.setAttribute('aria-expanded',String(!saveChoice.hidden));
};
byId('checkoutBuy').onclick=()=>{
 if(checkout.hidden||!selected.size)return;
 const count=[...selected].filter(id=>!owned.has(id)).length;
 if(!purchase([...selected],saveAvatar))return;
 selected.clear();closeCheckout();
 if(count===1)toast('toast-cart','1 Item Purchased');
 else if(count>1)toast('toast-buy',count+' items purchased');
 if(saveAvatar){
   clearTimeout(toastTimer);
   toastTimer=setTimeout(()=>toast('toast-save','Avatar Saved!'),1500);
 }
};
function openCloset(){
 const box=byId('inventory');box.replaceChildren();
 for(const id of owned){
   const b=document.createElement('button');b.textContent=products[id].name+' · Owned';
   b.onclick=()=>{
     byId('closet').hidden=true;
     if(id==='room')wornRoom=!wornRoom;
     else selected.add(id);
     renderMarket();queueTurnPaint();
   };
   box.append(b);
 }
 if(!owned.size)box.textContent='No purchased items yet.';
 byId('closet').hidden=false;
}
byId('customizeLink').onclick=openCloset;byId('closetClose').onclick=()=>{byId('closet').hidden=true};
byId('marketAction').onclick=()=>{
 if(selected.size>1){clearTimeout(toastTimer);byId('marketToast').hidden=true;checkout.hidden=false;drawCheckout();byId('checkoutBack').focus({preventScroll:true})}
 else if(!due())openCloset();else openBuy([...selected][0]);
};
byId('marketMore').onclick=()=>{
 if(selected.size>1){selected.clear();renderMarket()}else openBuy([...selected][0]);
};
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||page!=='avatar')return;
 if(!shade.hidden)closeBuy();else if(!checkout.hidden)closeCheckout();else byId('closet').hidden=true;
});
scroll.addEventListener('scroll',()=>{byId('shopWallet').style.transform='translateY(-'+Math.min(110,scroll.scrollTop)+'px)'},{passive:true});

// Some touch browsers swallow the next synthesized click after a captured
// Grinch drag. A stationary tap on a fixed control should activate once.
let controlTouch=null;
screen.addEventListener('touchstart',event=>{
 const button=event.target.closest('button:not(.package)');
 const point=event.touches[0];
 controlTouch=event.touches.length===1&&button&&!button.disabled?
   {button,id:point.identifier,x:point.clientX,y:point.clientY}:null;
},{passive:true});
screen.addEventListener('touchmove',event=>{
 if(!controlTouch)return;
 const point=event.touches[0];
 if(event.touches.length!==1||Math.hypot(point.clientX-controlTouch.x,point.clientY-controlTouch.y)>8)controlTouch=null;
},{passive:true});
screen.addEventListener('touchcancel',()=>{controlTouch=null},{passive:true});
screen.addEventListener('touchend',event=>{
 const tap=controlTouch;controlTouch=null;
 if(!tap||!event.cancelable)return;
 const point=event.changedTouches[0];
 if(point.identifier!==tap.id||!tap.button.contains(document.elementFromPoint(point.clientX,point.clientY)))return;
 event.preventDefault();tap.button.click();
},{passive:false});

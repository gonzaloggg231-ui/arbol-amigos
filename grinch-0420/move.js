const clampMove=(value,min,max)=>Math.max(min,Math.min(max,value));
function localPointer(event){
 const rect=screen.getBoundingClientRect(),ratio=screen.offsetWidth/rect.width;
 return {x:(event.clientX-rect.left)*ratio,y:(event.clientY-rect.top)*ratio};
}
const avatarControl=byId('moveAvatar'),stage=byId('movingStage');
const avatarCanvas=byId('avatarView');
const brush=avatarCanvas.getContext('2d');
const breathCanvas=byId('turnedBreath'),breathBrush=breathCanvas.getContext('2d');
const breathingSheets=new Map();
const frameCount=96,framesPerSheet=12;
const sheets=[];
const roomSheets=[];
let yaw=0,avatarDrag=null,paintRequest=0,paintedFrame=-1;
let recenterRequest=0,breathFrame=-1;
let grinchDrag=null,edgeFrame=0,hoverRow=null;

function preloadTurn(room=false){
 const bank=room?roomSheets:sheets;
 if(bank.length)return;
 for(let i=0;i<frameCount/framesPerSheet;i++){
   const sheet=new Image();
   bank.push(sheet);
   sheet.onload=queueTurnPaint;
   sheet.src=(room?'turn-room':'turn')+'/views-'+i+'.webp';
   if(sheet.decode)sheet.decode().catch(()=>{});
 }
}
function paintTurn(){
 paintRequest=0;
 if(page!=='avatar')return;
 const frame=Math.round(yaw/360*frameCount)%frameCount;
 updateDance();
 if(frame===0&&!avatarDrag){
   stage.hidden=true;
   paintedFrame=-1;
   breathCanvas.hidden=true;breathFrame=-1;
   return;
 }
 const room=activeRoom();
 const key=frame+(room?frameCount:0);
 preloadTurn(room);
 const sheet=(room?roomSheets:sheets)[Math.floor(frame/framesPerSheet)];
 if(!sheet?.complete||!sheet.naturalWidth)return;
 const i=frame%framesPerSheet,w=avatarCanvas.width,h=avatarCanvas.height;
 if(paintedFrame!==key){
   brush.drawImage(sheet,(i%4)*w,Math.floor(i/4)*h,w,h,0,0,w,h);
   paintedFrame=key;
 }
 stage.hidden=false;
 if(avatarDrag||recenterRequest){
   breathCanvas.hidden=true;return;
 }
 const url=(room?'turn-room':'turn')+'-breath/views-'+Math.floor(frame/framesPerSheet)+'.webp';
 if(!breathingSheets.has(url)){
   const img=new Image();img.onload=queueTurnPaint;img.src=url;breathingSheets.set(url,img);
 }
 const breath=breathingSheets.get(url);
 breathCanvas.hidden=!breath.complete||!breath.naturalWidth;
 if(!breathCanvas.hidden&&breathFrame!==key){
   breathBrush.drawImage(breath,(i%4)*w,Math.floor(i/4)*h,w,h,0,0,w,h);
   breathFrame=key;
 }
}
function queueTurnPaint(){
 if(!paintRequest)paintRequest=requestAnimationFrame(paintTurn);
}
function turnAvatar(degrees){
 yaw=((degrees%360)+360)%360;
 avatarControl.setAttribute('aria-valuenow',Math.floor(yaw));
 avatarControl.setAttribute('aria-valuetext',Math.round(yaw)%360+' degrees');
 queueTurnPaint();
}
function stopRecentering(){cancelAnimationFrame(recenterRequest);recenterRequest=0}
function resumeEmote(){
 if(page!=='avatar'||!selected.has('emote')){stopRecentering();return}
 if(avatarDrag||recenterRequest||yaw===0)return;
 const from=yaw>180?yaw-360:yaw,start=performance.now(),duration=120+Math.abs(from)*1.7;
 function advance(now){
   const progress=Math.min(1,(now-start)/duration);
   turnAvatar(from*(1-progress)*(1-progress));
   recenterRequest=progress<1?requestAnimationFrame(advance):0;
 }
 recenterRequest=requestAnimationFrame(advance);
}
function endAvatarDrag(){
 if(!avatarDrag)return;
 const id=avatarDrag.id;
 avatarDrag=null;
 avatarControl.classList.remove('held');
 if(avatarControl.hasPointerCapture(id))avatarControl.releasePointerCapture(id);
 queueTurnPaint();resumeEmote();
}
avatarControl.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 stopRecentering();
 preloadTurn();
 avatarDrag={id:e.pointerId,start:localPointer(e).x,angle:yaw};
 avatarControl.setPointerCapture(e.pointerId);
 avatarControl.classList.add('held');
 queueTurnPaint();
};
function trackTurn(e){
 if(avatarDrag?.id!==e.pointerId)return;
 const dx=localPointer(e).x-avatarDrag.start;
 turnAvatar(avatarDrag.angle+dx*180/avatarControl.offsetWidth);
}
avatarControl.onpointermove=trackTurn;
avatarControl.onpointerup=e=>{
 if(avatarDrag?.id===e.pointerId){trackTurn(e);endAvatarDrag()}
};
avatarControl.onpointercancel=avatarControl.onlostpointercapture=endAvatarDrag;
avatarControl.onkeydown=e=>{
 const target={ArrowLeft:yaw-15,ArrowRight:yaw+15,Home:0,End:356.25}[e.key];
 if(target===undefined)return;
 e.preventDefault();stopRecentering();preloadTurn();turnAvatar(target);resumeEmote();
};
preloadTurn();
function setHover(row){
 if(hoverRow===row)return;hoverRow?.button.classList.remove('drop-target');hoverRow=row;row?.button.classList.add('drop-target');
}
function targetPackage(p){
 if(p.x<190||p.x>941||p.y<101||p.y>=741)return null;
 return rows.find(row=>row.remaining>0&&Math.abs(p.y+scroll.scrollTop-row.y)<=29)||null;
}
function dragFrame(){
 if(!grinchDrag)return;
 const p=grinchDrag.point;
 if(grinchDrag.moved){
   const speed=p.y>690?(p.y-690)/5:p.y<120?(p.y-120)/6:0;
   if(speed)scroll.scrollTop+=speed;
   setHover(targetPackage(p));
 }
 edgeFrame=requestAnimationFrame(dragFrame);
}
function endGrinchDrag(drop){
 if(!grinchDrag)return;
 const {id,point,moved}=grinchDrag;
 const target=drop&&moved?targetPackage(point):null;
 grinchDrag=null;cancelAnimationFrame(edgeFrame);setHover(null);actor.classList.remove('held');
 if(actor.hasPointerCapture(id))actor.releasePointerCapture(id);
 placeActor(position.x,position.y);
 if(target)raid(rows.indexOf(target),true);
}
actor.onpointerdown=e=>{
 if(page!=='shop'||!e.isPrimary||e.button!==0)return;
 // Catching him before delivery rolls the pending collection back.
 if(busy){
   session++;busy=false;grabHand.hide();wallet(balance);byId('haul').textContent='';
   rows.forEach(row=>{row.button.classList.remove('picked');rowAmount(row,row.remaining)});
   byId('fx').querySelectorAll('.loot').forEach(n=>n.remove());
 }
 const p=localPointer(e);grinchDrag={id:e.pointerId,point:p,start:p,origin:{...position},moved:false};
 actor.setPointerCapture(e.pointerId);actor.classList.add('held');dragFrame();
};
actor.onpointermove=e=>{
 if(!grinchDrag||e.pointerId!==grinchDrag.id)return;
 const p=localPointer(e),g=grinchDrag;g.point=p;
 const dx=p.x-g.start.x,dy=p.y-g.start.y;
 if(Math.hypot(dx,dy)>3)g.moved=true;
 if(g.moved)placeActor(clampMove(g.origin.x+dx,52,1081),clampMove(g.origin.y+dy,130,740),clampMove(dx*.018,-5,5));
};
actor.onpointerup=e=>{if(grinchDrag?.id===e.pointerId){actor.onpointermove(e);endGrinchDrag(true)}};
actor.onpointercancel=actor.onlostpointercapture=()=>endGrinchDrag(false);
function cancelMovement(){endAvatarDrag();stopRecentering();endGrinchDrag(false)}
addEventListener('blur',cancelMovement);

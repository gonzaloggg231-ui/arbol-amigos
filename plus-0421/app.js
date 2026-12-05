'use strict';
const $=id=>document.getElementById(id);
const pages=['launch','home','shop','market'],modal=$('modal');
let page='launch',previous='home',active=false,claimed=false,owned=false,trying=false,balance=33;
let noticeTimer=0;
let receiptTimer=0;
const mobileDock=matchMedia('(max-width:600px) and (orientation:portrait)');
function resize(){
  const scale=Math.min(innerWidth/850,innerHeight/558);
  const left=(innerWidth-850*scale)/2,top=(innerHeight-558*scale)/2;
  Object.assign($('ipad').style,{left:left+'px',top:top+'px',transform:'scale('+scale+')'});
  const css=document.documentElement.style;
  css.setProperty('--scene-scale',scale);
  css.setProperty('--offer-left',(left+677/2266*850*scale)+'px');
  css.setProperty('--offer-top',(top+179/1488*558*scale)+'px');
  css.setProperty('--scene-height',558*scale+'px');
  if(modal.open&&modal.classList.contains('docked'))placePanel(true);
}
addEventListener('resize',resize);resize();
function show(name){
  if(page==='market'&&name!=='market'&&modal.classList.contains('docked'))closeDialog();
  if(name==='shop')previous=page;
  pages.forEach(id=>{$(id).hidden=id!==name});page=name;
}
function wallet(){
  document.querySelectorAll('[data-balance]').forEach(n=>{n.textContent=balance.toLocaleString('en-US')});
  $('avatar-wallet').setAttribute('aria-label','Open shop, '+balance+' Robux');
}
function toast(message){
  clearTimeout(noticeTimer);$('notice').textContent=message;$('notice').hidden=false;
  noticeTimer=setTimeout(()=>{$('notice').hidden=true},1800);
}
function undock(){
  document.body.append(modal);modal.classList.remove('docked');
  $('drops').hidden=false;$('card-dock').hidden=true;$('mobile-dock').hidden=true;
  document.body.classList.remove('mobile-puzzle');
}
function closeDialog(){
  clearTimeout(receiptTimer);
  plusPuzzle.close();if(modal.open)modal.close();
  if(modal.classList.contains('docked')){undock();$('drops').focus({preventScroll:true})}
}
function placePanel(dock){
  const host=dock?$(mobileDock.matches?'mobile-dock':'card-dock'):document.body;
  if(modal.parentElement!==host){
    if(modal.open)modal.close();
    if(modal.classList.contains('docked'))undock();
    if(dock){
      host.hidden=false;host.append(modal);modal.classList.add('docked');
      $('drops').hidden=host===$('card-dock');
      document.body.classList.toggle('mobile-puzzle',host===$('mobile-dock'));
    }
  }
  if(!modal.open){if(dock)modal.show();else modal.showModal()}
}
$('close').onclick=closeDialog;
modal.addEventListener('close',()=>{if(!modal.open)plusPuzzle.close()});
modal.addEventListener('cancel',()=>plusPuzzle.close());
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&modal.open&&modal.classList.contains('docked')){e.preventDefault();closeDialog()}
});
function panel(view,title,description,hero){
  clearTimeout(receiptTimer);
  plusPuzzle.close();modal.dataset.view=view;
  $('heading').textContent=title;$('description').textContent=description;
  $('description').hidden=!description;$('hero').hidden=!hero;
  if(hero)$('hero').style.backgroundImage='url(media/'+hero+'.webp)';
  $('extra').replaceChildren();$('footer').replaceChildren();
  placePanel(page==='market'&&(view==='puzzle'||view==='reward'));
  modal.querySelector('article').focus({preventScroll:true});
  modal.scrollTop=0;
}
function action(label,callback,primary=true){
  const button=document.createElement('button');button.textContent=label;
  if(primary)button.className='primary';
  button.onclick=callback;$('footer').append(button);return button;
}
function plus(){
  if(!active){
    panel('offer','Plus is free for Plus Days!','Customize your look, explore Plus benefits, and play the daily puzzle.');
    $('extra').innerHTML='<ul class="benefits"><li>Customize themes, frames, and more</li><li>10% off items and avatars</li><li>Complete the Plus puzzle for 500 Robux</li></ul>';
    action('Try Plus for free',()=>{active=true;plus()});return;
  }
  panel('welcome','Your Plus Days starts here','Rebuild the three featured accessories in the Marketplace to unlock your reward.','welcome-portrait');
  $('extra').innerHTML='<div class="plus-reward"><img src="media/coin.webp" alt="">500 Robux</div>';
  if(claimed){$('description').textContent='You completed the puzzle and collected your reward.';action('Done',closeDialog)}
  else action(plusPuzzle.finished?'View reward':'Play puzzle',plusPuzzle.finished?reward:puzzle);
}
function puzzle(){
  if(!active){plus();return}
  show('market');$('catalog').scrollTop=0;
  if(plusPuzzle.finished){reward();return}
  panel('puzzle','Plus Days accessory puzzle','Drag each piece into place, or tap a piece and its spot.');
  plusPuzzle.mount($('extra'),reward);
}
function renderRewardPanel(){
  panel('reward',claimed?'Reward collected':'Collection complete!',claimed?'Your balance is '+balance+' Robux.':'All three accessories are in place. Your Plus Days reward is ready.');
  $('hero').hidden=false;$('hero').style.backgroundImage='url(media/plus-drops.svg)';
  $('extra').innerHTML='<div class="gain"><img src="media/coin.webp" alt="">500 Robux</div>';
}
function reward(){
  if(!plusPuzzle.finished||!active){plus();return}
  renderRewardPanel();
  if(claimed){action('Done',closeDialog);return}
  function claimReward(){
    if(claimed||!active||!plusPuzzle.finished)return;
    claimed=true;balance+=500;wallet();$('drops').querySelector('span').textContent='Puzzle complete ✓';
    $('drops').setAttribute('aria-label','View completed Plus Days puzzle');
    renderRewardPanel();
    receiptTimer=setTimeout(closeDialog,3500);
  }
  const claimButton=action('Claim 500 Robux',claimReward);
  claimButton.addEventListener('pointerup',event=>{
    if(event.pointerType!=='touch'||!event.isPrimary)return;
    if(document.elementFromPoint(event.clientX,event.clientY)===claimButton)claimReward();
  });
}
document.querySelectorAll('[data-plus]').forEach(button=>{button.onclick=plus});
$('drops').onclick=puzzle;
document.querySelectorAll('[data-page]').forEach(button=>{button.onclick=()=>show(button.dataset.page)});
document.querySelector('.back').onclick=()=>show(previous);
function renderEmote(){
  $('emote').setAttribute('aria-pressed',String(trying));$('actions').hidden=!trying;
  const src='media/'+(trying?'dance':'idle')+'.webp';
  if($('motion').getAttribute('src')!==src)$('motion').src=src;
  $('buy-emote').textContent=owned?'Equipped · Jamal Brazil Groove':'Buy · 31 Robux';
  $('buy-emote').disabled=owned;
}
$('emote').onclick=()=>{trying=!trying;renderEmote()};
$('buy-emote').onclick=()=>{
  if(owned||!trying)return;
  panel('buy','Buy item','Jamal Brazil Groove');
  $('extra').innerHTML='<button class="saving" aria-expanded="false" aria-label="Show Plus savings">Saving 3 Robux with Plus</button><div class="price-info" hidden>34 Robux · 31 with Plus</div>';
  const saving=$('extra').querySelector('.saving'),info=saving.nextElementSibling;
  saving.onclick=()=>{info.hidden=!info.hidden;saving.setAttribute('aria-expanded',String(!info.hidden))};
  action('Buy',()=>{
    if(owned||balance<31)return;
    owned=true;balance-=31;wallet();renderEmote();closeDialog();toast('Purchased!');
  });
};
const packages=[[22500,'199.99'],[10000,'99.99'],[4500,'49.99'],[1700,'19.99'],[800,'9.99'],[400,'4.99']];
for(const [value,price] of packages){
  const row=document.createElement('div');row.className='package';
  row.innerHTML='<img src="media/coin.webp" alt="">'+value.toLocaleString('en-US')+'<span>USD '+price+'</span>';$('packages').append(row);
}
$('start').onclick=()=>{
  const btn=$('start');if(btn.disabled)return;btn.disabled=true;
  const video=document.createElement('video');video.id='opening';video.muted=true;video.playsInline=true;
  let done=false,timer;
  function arrive(){if(done)return;done=true;clearTimeout(timer);video.remove();btn.disabled=false;show('home');plus()}
  video.addEventListener('ended',arrive,{once:true});video.addEventListener('error',arrive,{once:true});
  $('launch').append(video);timer=setTimeout(arrive,5100);video.src='media/start.mp4';video.play().catch(arrive);
};
wallet();renderEmote();
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

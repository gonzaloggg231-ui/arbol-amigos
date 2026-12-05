'use strict';
const plusPuzzle=(()=>{
  const cols=3, rows=2, count=cols*rows;
  const solved=new Set();
  const order=Array.from({length:count},(_,i)=>i);
  for(let i=count-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  if(order.every((value,i)=>value===i))order.reverse();
  const paths=[];
  for(let id=0;id<count;id++){
    const col=id%cols,row=Math.floor(id/cols);
    let x=col*100,y=row*100,d='M'+x+' '+y;
    function edge(dx,dy,sign){
      const point=(along,out=0)=>[x+dx*along+dy*out*sign,y+dy*along-dx*out*sign].join(' ');
      if(sign){
        d+=' L'+point(.40)+' C'+point(.52,0)+' '+point(.32,.15)+' '+point(.5,.15);
        d+=' C'+point(.68,.15)+' '+point(.48,0)+' '+point(.60);
      }
      d+=' L'+point(1);x+=dx;y+=dy;
    }
    const vertical=(c,r)=>(c+r)%2===0?1:-1;
    const horizontal=c=>c%2===0?-1:1;
    edge(100,0,row?-horizontal(col):0);
    edge(0,100,col<cols-1?vertical(col,row):0);
    edge(-100,0,row<rows-1?horizontal(col):0);
    edge(0,-100,col?-vertical(col-1,row):0);
    paths.push(d+' Z');
  }
  const art=id=>{
    const col=id%cols,row=Math.floor(id/cols);
    return '<svg aria-hidden="true" viewBox="'+(col*100-18)+' '+(row*100-18)+' 136 136"><path d="'+paths[id]+'" fill="url(#puzzleArt)" stroke="#fff" stroke-width="1.25" stroke-linejoin="round"/></svg>';
  };
  let cancelDrag=()=>{};
  function mount(host,onComplete){
    cancelDrag();
    let chosen=null,drag=null,revealTimer;
    host.innerHTML='<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs><pattern id="puzzleArt" patternUnits="userSpaceOnUse" width="300" height="200"><image href="media/plus-drops.svg" width="300" height="200" preserveAspectRatio="none"/></pattern></defs></svg><div class="puzzle-area"><div class="board" aria-label="Puzzle board"></div><div class="tray" aria-label="Pieces"></div></div><p id="progress" role="status"></p>';
    const board=host.querySelector('.board'),tray=host.querySelector('.tray'),progress=host.querySelector('#progress');
    const pieces=[],slots=[];
    const status=message=>{progress.textContent=solved.size+' / '+count+' pieces'+(message?' · '+message:'')};
    function select(id){
      chosen=id;
      pieces.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===id)));
      status('Choose a spot on the board');
    }
    function place(id,target){
      if(id===null||solved.has(id)||solved.has(target))return;
      if(id!==target){status('Try a different spot');return}
      solved.add(id);chosen=null;
      pieces[id].classList.add('used');pieces[id].disabled=true;
      const slot=slots[id];slot.innerHTML=art(id);slot.classList.add('placed');slot.disabled=true;
      slot.setAttribute('aria-label','Piece placed');status();
      const otherHalf=(id+cols)%count;
      if(solved.has(otherHalf)){
        slot.classList.add('lit');slots[otherHalf].classList.add('lit');
      }
      if(solved.size===count){
        board.classList.add('complete');
        status('Collection complete!');
        revealTimer=setTimeout(onComplete,matchMedia('(prefers-reduced-motion: reduce)').matches?150:1350);
        return;
      }
      tray.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    }
    for(let id=0;id<count;id++){
      const slot=document.createElement('button');
      slot.className='slot';slot.dataset.slot=id;slot.setAttribute('aria-label','Row '+(Math.floor(id/cols)+1)+', column '+(id%cols+1));
      slot.onclick=()=>chosen===null?status('Select a piece first'):place(chosen,id);
      slots[id]=slot;board.append(slot);
      if(solved.has(id)){slot.innerHTML=art(id);slot.classList.add('placed');slot.disabled=true}
    }
    function clear(){
      if(!drag)return;
      const old=drag;drag=null;old.ghost?.remove();
      if(old.button.hasPointerCapture(old.pointer))old.button.releasePointerCapture(old.pointer);
    }
    cancelDrag=()=>{clear();clearTimeout(revealTimer)};
    for(const id of order){
      const button=document.createElement('button');pieces[id]=button;
      button.className='piece';button.type='button';button.setAttribute('aria-label','Select piece '+(order.indexOf(id)+1));
      button.setAttribute('aria-pressed','false');button.innerHTML=art(id);tray.append(button);
      if(solved.has(id)){button.classList.add('used');button.disabled=true}
      button.onclick=()=>{if(!solved.has(id))select(id)};
      button.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        clear();select(id);
        drag={button,pointer:e.pointerId,x:e.clientX,y:e.clientY,ghost:null};
        button.setPointerCapture(e.pointerId);
      };
      button.onpointermove=e=>{
        if(!drag||drag.pointer!==e.pointerId)return;
        if(!drag.ghost){
          if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
          drag.ghost=button.firstElementChild.cloneNode(true);drag.ghost.classList.add('ghost');
          drag.ghost.style.width=(board.getBoundingClientRect().width/cols*1.36)+'px';
          host.closest('dialog').append(drag.ghost);
        }
        Object.assign(drag.ghost.style,{left:e.clientX+'px',top:e.clientY+'px'});
      };
      button.onpointerup=e=>{
        if(!drag||drag.pointer!==e.pointerId)return;
        const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');clear();
        if(slot)place(id,Number(slot.dataset.slot));
      };
      button.onpointercancel=button.onlostpointercapture=clear;
    }
    status();
  }
  return {mount,close:()=>cancelDrag(),get finished(){return solved.size===count}};
})();

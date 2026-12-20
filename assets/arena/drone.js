// Local broadcast camera. Player positions and network state are read-only.
const droneButton=document.createElement('button');
droneButton.id='droneBtn';
droneButton.className='chip';
$('camBtn').after(droneButton);
let droneId=null,shotTime=0,droneFrame=0;
function droneLabel(active){
  droneButton.textContent=active?'드론 종료':'드론 관전';
  droneButton.setAttribute('aria-pressed',String(active));
}
droneLabel(false);
droneButton.onclick=()=>{
  if(S.role!=='teacher')return;
  if(ceremony)ceremony.auto=false;
  droneId=null;shotTime=0;droneFrame=lastT;
  if(!document.body.classList.contains('phone')&&document.body.classList.contains('menuOpen'))$('menuBtn').click();
  setCamMode(S.camMode==='drone'?'overview':'drone');
};
let ceremony=null;
function victoryShot(t){
  const game=S.game;
  if(game.phase!=='end'||!game.winners?.length){
    if(ceremony){
      delete $('game').dataset.victory;
      winterArena.celebrate('',0);
      if(ceremony.auto&&S.camMode==='drone'){
        setCamMode(ceremony.mode,false);
        Object.assign(camS,ceremony.camera);
      }
      ceremony=null;
    }
    return;
  }
  if(!ceremony){
    const auto=S.role==='teacher'&&!droneMotion.matches;
    ceremony={start:t,auto,mode:S.camMode,camera:{...camS},ids:Object.keys(game.winnerIds)};
    if(auto){$('game').dataset.victory='on';setCamMode('drone',false);}
  }
  const seconds=Math.max(0,(t-ceremony.start)/1000);
  const index=Math.floor(Math.max(0,seconds-4)/5)%game.winners.length;
  const id=ceremony.ids[index];
  const target=id?S.players.get(id):null;
  winterArena.celebrate(target?.n||game.winners[index],seconds);
  if(S.camMode!=='drone')ceremony.auto=false;
  if(!ceremony.auto){delete $('game').dataset.victory;return;}
  const board=seconds<4||!target;
  const key=board?'board':id;
  if(ceremony.key!==key){
    ceremony.key=key;ceremony.from={...camS};
    ceremony.since=board?0:4+5*Math.floor((seconds-4)/5);
  }
  const dest=board?{tx:0,ty:10,tz:Z3(214)+.92,yaw:0,pitch:.13,dist:Math.max(31,20/(camera.aspect*Math.tan(camera.fov*Math.PI/360)))}:
    {tx:X3(target.rx),ty:1.6,tz:Z3(target.ry),yaw:0,pitch:.44,dist:13};
  const u=Math.min(1,(seconds-ceremony.since)/(board?1.1:1.8));
  for(const k in dest)camS[k]=ceremony.from[k]+(dest[k]-ceremony.from[k])*u*u*(3-2*u);
}
function droneStep(dt){
  if(ceremony?.auto)return;
  // The movement step is capped at 50 ms. Use the render timestamp for broadcast shots.
  if(lastT>droneFrame)dt=Math.min(.6,(lastT-droneFrame)/1000);
  droneFrame=lastT;
  const eligible=p=>p&&!S.game.out[p.id]&&Number.isFinite(p.rx)&&Number.isFinite(p.ry);
  let target=S.players.get(droneId);
  shotTime-=dt;
  if(shotTime<=0||!eligible(target)){
    const candidates=Array.from(S.players.values()).filter(eligible);
    const next=(candidates.indexOf(target)+1)%Math.max(1,candidates.length);
    target=candidates[next];
    droneId=target?.id;
    shotTime=6;
  }
  const reduced=droneMotion.matches;
  const blend=1-Math.exp(-dt*1.8);
  const x=target?X3(target.rx):0,z=target?Z3(target.ry):-1;
  camS.tx+=(x-camS.tx)*blend;
  camS.tz+=(z-camS.tz)*blend;
  camS.ty+=((target?1:0)-camS.ty)*blend;
  camS.dist+=((target?21:50)-camS.dist)*blend;
  camS.pitch+=((target ? .54 : .72)-camS.pitch)*blend;
  camS.yaw+=((target&&!reduced?Math.sin((6-shotTime)*.55)*.22:0)-camS.yaw)*blend;
}
const droneMotion=matchMedia('(prefers-reduced-motion: reduce)');
function releaseDrone(){if(S.camMode==='drone')setCamMode('free',false)}
cv.addEventListener('pointerdown',releaseDrone);
cv.addEventListener('wheel',releaseDrone,{passive:true});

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
  droneId=null;shotTime=0;droneFrame=lastT;
  if(!document.body.classList.contains('phone')&&document.body.classList.contains('menuOpen'))$('menuBtn').click();
  setCamMode(S.camMode==='drone'?'overview':'drone');
};
function droneStep(dt){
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

// Teacher-local playlist. Only the current question goes through the existing transport.
const waiting=[];
let running=false,current=null,bankRef=S.myBank,foldRound=-1;
const fold=$('foldQuestion'),quick=$('queueQuick');
function foldBody(hidden){
  $('arenaQuestionBody').hidden=hidden;
  fold.textContent=hidden?'문제 펼치기':'문제 접기';
  fold.setAttribute('aria-expanded',String(!hidden));
  foldRound=S.game.round;
}
fold.onclick=()=>foldBody(!$('arenaQuestionBody').hidden);
// Every role: a new question always opens unfolded.
function foldTick(){if(foldRound!==S.game.round)foldBody(false)}
$('qlist').insertAdjacentHTML('beforebegin',`
  <div class="queueBox">
    <div><button id="queueRun" class="btn g">자동 시작</button>
    <button id="queueAll" class="btn">전체 선택</button>
    <button id="queueClear" class="btn">대기 비우기</button>
    <strong id="queueStatus" role="status"></strong></div>
    <small>체크한 순서로 자동 판정 · 공개 5초 후 다음 문제<br>일시정지해도 현재 문제는 마감·판정됩니다.</small>
    <div id="queueOrder"></div>
    <details><summary>다음 문제 미리보기</summary><p id="nextPreview"></p></details>
    <button class="btn" id="skipNext">다음 문제 건너뛰기</button>
  </div>`);
function paintQueue(){
  const run=$('queueRun');
  run.textContent=running?'일시정지':current?'계속 진행':'자동 시작';
  run.disabled=!running&&!waiting.length&&!current;
  quick.hidden=!running&&!current;
  quick.textContent=running?'Ⅱ 일시정지 · '+waiting.length:'▶ 계속';
  $('queueStatus').textContent=(running?'진행 중':current?'일시정지':'대기')+' · '+waiting.length+'문제';
  const list=$('queueOrder');
  list.replaceChildren();
  const next=S.myBank[waiting[0]];
  $('nextPreview').textContent=next?[next.q,...(next.o||[]).map((o,i)=>(i+1)+'. '+o)].join('\n'):'대기 중인 문제가 없습니다.';
  $('skipNext').disabled=!next||!!current?.sent;
  waiting.forEach((index,pos)=>{
    const row=document.createElement('div');
    const title=document.createElement('span');
    title.textContent=(pos+1)+'. ['+(index+1)+'번] '+S.myBank[index].q;
    row.append(title);
    for(const d of [-1,1]){
      const btn=document.createElement('button');
      btn.textContent=d<0?'↑':'↓';
      btn.setAttribute('aria-label',(index+1)+'번 '+(d<0?'앞으로':'뒤로'));
      btn.disabled=!!current?.sent||!waiting.includes(waiting[pos+d]);
      btn.onclick=()=>{
        [waiting[pos],waiting[pos+d]]=[waiting[pos+d],waiting[pos]];
        const scroll=list.scrollTop;paintQueue();list.scrollTop=scroll;
      };
      row.append(btn);
    }
    list.append(row);
  });
  for(const box of $('qlist').querySelectorAll('input[data-queue]')){
    box.checked=waiting.includes(+box.dataset.queue);
    box.disabled=current?.item===S.myBank[+box.dataset.queue];
  }
}
$('skipNext').onclick=()=>{
  if(current?.sent||!waiting.length)return;
  toast((waiting.shift()+1)+'번을 대기열에서 건너뛰었습니다.');
  paintQueue();
};
function stopFlow(){
  running=false;current=null;paintQueue();
}
function refreshChoices(){
  if(bankRef!==S.myBank){bankRef=S.myBank;waiting.length=0;stopFlow();}
  for(const btn of $('qlist').querySelectorAll('.send')){
    const i=+btn.dataset.i;
    btn.closest('.qi').querySelector('.num').innerHTML=`<label><input type="checkbox" data-queue="${i}" aria-label="${i+1}번 자동 진행에 추가">${i+1}</label>`;
  }
  paintQueue();
}
new MutationObserver(refreshChoices).observe($('qlist'),{childList:true});
$('qlist').addEventListener('change',e=>{
  if(!e.target.matches('[data-queue]'))return;
  const i=+e.target.dataset.queue;
  if(e.target.checked)waiting.push(i);
  else waiting.splice(waiting.indexOf(i),1);
  paintQueue();
});
$('queueClear').onclick=()=>{waiting.length=0;paintQueue()};
// Queue every question not yet queued, in bank order; questions already asked this game go last.
$('queueAll').onclick=()=>{
  const free=S.myBank.map((_,i)=>i).filter(i=>!waiting.includes(i)&&S.myBank[i]!==current?.item);
  const fresh=free.filter(i=>!S.usedQ.has(S.myBank[i].q));
  waiting.push(...fresh,...free.filter(i=>!fresh.includes(i)));
  paintQueue();toast(free.length?free.length+'문제를 대기열에 추가했습니다.':'추가할 문제가 없습니다.');
};
quick.onclick=$('queueRun').onclick=()=>{
  if(S.role!=='teacher')return;
  running=!running;paintQueue();flowTick();
};
let cueRound=-1,cuePhase='',cueSecond=-1;
function flowTick(){
  const g=S.game,now=S.net.now();
  if(S.role!=='teacher')return;
  if(g.phase==='question'){
    const seconds=Math.ceil((g.endAt-now)/1000);
    if(cueRound!==g.round)sfx('start');
    if(seconds!==cueSecond&&seconds>0&&seconds<=3)sfx('tick');
    cueSecond=seconds;
  }
  if(g.phase==='locked'&&cuePhase!=='locked')sfx('lock');
  cueRound=g.round;cuePhase=g.phase;
  foldTick();
  if(!running&&!current)return;
  if(g.phase==='lobby'&&current&&!current.sent)return stopFlow();
  if(g.closed||g.phase==='end'||g.autoEndAt||S.leaving||bankRef!==S.myBank)return stopFlow();
  if(arenaConnection==='재연결 중'){running=false;paintQueue();return}
  if(current){
    const {item,round}=current;
    if(g.round<round&&current.sent){
      if(now-current.at>8000){stopFlow();toast('출제 응답을 확인하세요. 대기 목록을 유지합니다.')}
      return;
    }
    if(g.round!==round||g.q!==item.q||g.qtype!==item.t||g.opts.join('\n')!==(item.o||[]).join('\n')){
      stopFlow();return;
    }
    if(current.sent){
      current.sent=false;
      const pos=waiting.indexOf(current.index);
      if(pos>=0)waiting.splice(pos,1);
      paintQueue();
    }
    if(g.phase==='locked'&&!current.judged){
      current.judged=true;judge(item.a);return;
    }
    if(g.phase!=='reveal')return;
    current.nextAt??=now+5000;
    if(now<current.nextAt)return;
    if(!waiting.length)return stopFlow();
    if(!running)return;
    current=null;
  }
  if(!waiting.length)return stopFlow();
  if(!running||!['lobby','reveal'].includes(g.phase))return;
  const index=waiting[0],item=S.myBank[index];
  if(ARENA_TRANSPORT==='websocket'&&(!item||item.q.length>500||item.o?.some(o=>o.length>180))){
    stopFlow();toast('문제는 500자, 보기는 180자 이내로 준비해 주세요.');return;
  }
  current={item,index,round:g.round+1,sent:true,at:now};
  if(!askQuestion(item.q,item.a,item.e,item.t,item.o))return stopFlow();
  paintQueue();
}

// Lower music during cues without changing the saved volume or starting playback.
let duckTimer;
function duckCue(k){
  if(!BGM.on||S.mute)return;
  if(BGM.audio)BGM.audio.volume=BGM.volume*.32;
  if(BGM.master)BGM.master.gain.setTargetAtTime(.16,AC.currentTime,.04);
  clearTimeout(duckTimer);
  duckTimer=setTimeout(()=>{
    if(BGM.audio)BGM.audio.volume=BGM.volume;
    if(BGM.master)bgmApplyVolume();
  },k==='win'?2000:k==='tick'?500:1100);
}

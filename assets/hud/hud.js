/* PHASE02 HUD PRESENTATION START */
// Read-only view of existing game state. No network calls, clocks, game writes or render loop.
const ARENA_TRANSPORT='__TRANSPORT__';
let arenaMemo=null,arenaOptionsMemo=null,arenaConnection='';
function arenaText(id,value){const n=$(id);if(n.textContent!==value)n.textContent=value;}
function arenaAttr(n,key,value){value=String(value);if(n.getAttribute(key)!==value)n.setAttribute(key,value);}
function arenaHide(id,value){const n=$(id);if(n.hidden!==value)n.hidden=value;}
function renderArenaHud(){
  const panel=$('arenaHud'),game=$('game'),g=S.game;
  const theme=$('join').dataset.theme || 'default';
  if(game.dataset.theme!==theme)game.dataset.theme=theme;
  if(!S.net){arenaHide('arenaHud',true);return;}
  arenaHide('arenaHud',false);arenaHide('qbar',false);if(game.dataset.role!==S.role)game.dataset.role=S.role;
  const total=S.players?.size,alive=Number.isFinite(total)?aliveCount():null;
  const out=S.role==='student' && !!g.out?.[S.id],late=!!g.late?.[S.id];
  const active=['question','judging','locked'].includes(g.phase);
  const picked=active && !out && S.role==='student' && S.me ? (g.phase==='locked'?g.picks?.[S.id]:zoneOf(S.me.x,S.me.y)) : null;
  const seconds=g.phase==='question' && Number.isFinite(g.endAt)?Math.max(0,Math.ceil((g.endAt-NOW())/1000)):null;
  const connection=ARENA_TRANSPORT==='websocket'?(arenaConnection || '서버 연결됨'):(DEMO?'브라우저 데모 연결':'연결 상태 미확인');
  const values=[g,g.phase,g.round,total,alive,out,late,picked,seconds,theme,connection];
  if(arenaMemo && values.every((v,i)=>v===arenaMemo[i]))return;
  arenaMemo=values;if(game.dataset.phase!==g.phase)game.dataset.phase=g.phase;if(game.dataset.spectator!==String(out))game.dataset.spectator=String(out);
  arenaText('arenaRound',`ROUND ${g.round?String(g.round).padStart(2,'0'):'—'}`);
  arenaText('arenaAlive',Number.isFinite(total)?`생존 ${alive} / ${total}`:'생존 — / —');
  arenaText('arenaConnection',connection);
  const names={lobby:'시작 대기',question:'문제 진행',judging:'선택 마감 중',locked:'선택 마감',reveal:'정답 공개',end:'경기 종료'};
  arenaText('qbNum',`${g.round?'Q'+String(g.round).padStart(2,'0')+' · ':''}${names[g.phase] || '상태 확인 중'}`);
  arenaText('qbText',g.q || (g.phase==='end'?'오늘의 도전을 마쳤습니다.':'골든벨이 곧 시작됩니다.'));
  const opts=$('arenaOptions');arenaHide('arenaOptions',g.qtype!=='mc' || !g.q);
  const showAnswer=['reveal','end'].includes(g.phase) && g.answer!=null;
  const optionValues=[g.opts,g.qtype,g.q,picked,showAnswer?g.answer:null];
  if(!arenaOptionsMemo || !optionValues.every((v,i)=>v===arenaOptionsMemo[i])){
    opts.replaceChildren();
    if(!opts.hidden)for(const [i,value] of (g.opts || []).entries()){
      const li=document.createElement('li');li.textContent=`${ZLBL[i+1] || i+1}  ${value}`;li.dataset.zone=String(i+1);li.dataset.selected=String(picked===String(i+1));li.dataset.correct=String(showAnswer && g.answer===String(i+1));opts.append(li);
    }
    arenaOptionsMemo=optionValues;
  }
  let answer='';
  if(showAnswer){const label=ZLBL[g.answer] || String(g.answer);answer=`정답 ${label}${g.qtype==='mc' && g.opts?.[+g.answer-1]?' · '+g.opts[+g.answer-1]:''}${g.allRevive?' · 모두 틀려 전원 생존':''}${g.exp?'\n해설 · '+g.exp:''}`;}
  if(g.phase==='end' && Array.isArray(g.winners))answer+=(answer?'\n':'')+(g.winners.length?'우승 · '+g.winners.join(', '):'경기가 종료되었습니다.');
  arenaText('arenaAnswer',answer);arenaHide('arenaAnswer',!answer);
  const timed=seconds!==null;arenaHide('arenaTimer',!timed);
  const urgent=timed && seconds<=5;if($('qbar').dataset.urgent!==String(urgent))$('qbar').dataset.urgent=String(urgent);
  arenaText('qbTime',timed?`${urgent?'마감 임박 · ':''}${seconds}초${seconds===0?' · 마감 신호 대기':''}`:'');
  const duration=Number.isFinite(g.dur) && g.dur>0?g.dur:null;
  arenaHide('arenaTrack',!timed || !duration);
  if(timed && duration){const remain=Math.max(0,Math.min(duration,seconds));arenaAttr($('arenaTrack'),'aria-valuemin',0);arenaAttr($('arenaTrack'),'aria-valuemax',duration);arenaAttr($('arenaTrack'),'aria-valuenow',remain);$('arenaFill').style.width=(remain/duration*100)+'%';}
  let state=S.role==='teacher'?'교사 · 기존 교사 메뉴에서 경기를 진행하세요.':out?`${late?'늦은 입장 · ':''}탈락 · 관전 중 · 경기장 바깥에서 이동할 수 있어요.`:'도전자 · 바닥 터치 또는 방향키로 이동하세요.';
  if(!out && S.role==='student' && active)state+=` ${g.phase==='locked'?'마감 선택':'현재 구역'}: ${picked?(ZLBL[picked] || picked):'선택 없음'}.`;
  if(['judging','locked'].includes(g.phase))state+=' 선택 마감 · 정답 공개를 기다려 주세요.';
  if(g.phase==='end')state='경기 종료 · 결과를 확인하세요.'+(out?' 관전 중.':'');
  if(arenaConnection==='재연결 중')state='연결이 끊어져 재연결 중입니다. 표시된 경기 정보는 마지막 수신 상태입니다.';
  arenaText('arenaState',state);
}
// These messages are emitted only by the existing WebSocket transport callbacks.
function arenaReadConnectionMessage(message){return message==='연결이 끊어졌습니다. 자동 재연결 중…'?'재연결 중':message==='서버에 재연결되었습니다.'?'서버 연결됨':message.startsWith('접속 거절:')?'접속 거절':null;}
new MutationObserver(()=>{const next=arenaReadConnectionMessage($('toast').textContent);if(next)arenaConnection=next;}).observe($('toast'),{childList:true,characterData:true,subtree:true});
new ResizeObserver(()=>{const value=Math.ceil($('arenaHud').getBoundingClientRect().bottom)+'px';if($('game').style.getPropertyValue('--arena-hud-bottom')!==value)$('game').style.setProperty('--arena-hud-bottom',value);}).observe($('arenaHud'));
for(const id of ['arenaQuestionBody','tbar'])$(id).addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))e.stopPropagation();});
/* PHASE02 HUD PRESENTATION END */

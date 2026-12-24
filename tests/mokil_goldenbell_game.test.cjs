const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
function part(start,end){const a=html.indexOf(start),b=html.indexOf(end,a+start.length);assert(a>=0&&b>a,start);return html.slice(a,b)}
function setup(mode='auto'){
  const controls={sDur:{value:'10'},sJudgeMode:{value:mode},sRevive:{checked:false}},wire=[],timers=[],patches=[],events={},toasts=[];let now=1000;
  const S={id:'teacher',me:{id:'teacher'},keys:{},emoteCool:0,players:new Map(),pending:null,usedQ:new Set(),game:{phase:'lobby',round:0,out:{},qtype:'ox'},net:{now:()=>now,putGame:g=>wire.push(g),patch:(id,p)=>patches.push(p)}};
  const ctx=vm.createContext({S,$:id=>controls[id]||={},applyGame:g=>S.game=g,uid:()=>String(now),clean:o=>JSON.parse(JSON.stringify(o)),esc:String,renderBank(){},setPanel(){},addLog(){},sfx(){},toast:m=>toasts.push(m),localStorage:{setItem(){}},setTimeout:(fn,ms)=>timers.push({fn,ms}),performance:{now:()=>now},document:{querySelectorAll:()=>[]},addEventListener:(name,fn)=>events[name]=fn,AC:null,EMOTE_SFX:{},EMO_ICON:{jump:'🦘',wave:'👋'},ZLBL:{O:'O',X:'X',1:'①',2:'②',3:'③',4:'④'}});
  const teacherStart=html.includes('function validAnswer(')?'function validAnswer(':'function askQuestion(';
  vm.runInContext([part('const W = 1280','const ZRGB'),part('function inZone(','const randomSpawn'),part('function normGame(','S.game = normGame();'),part('function setGame(','function applyGame('),part(teacherStart,'function endGame('),part('function teacherTick(','/* ---------- 봇'),part('function doEmote(','/* =========================================================\n   입력'),part('const MOVE_KEYS','addEventListener(\'keyup\'')].join('\n'),ctx);
  return {ctx,S,controls,wire,timers,patches,events,toasts,advance:n=>now+=n};
}
function finish(s){s.advance(11000);s.ctx.teacherTick();assert.equal(s.S.game.phase,'judging');const lock=s.timers.find(t=>t.ms===900);assert(lock);lock.fn();assert.equal(s.S.game.phase,'locked');s.ctx.teacherTick()}
test('auto OX waits for lock, reveals once and keeps preset answer private until then',()=>{
  const s=setup();s.S.players.set('p1',{id:'p1',x:380,y:500});s.S.players.set('p2',{id:'p2',x:900,y:500});
  s.ctx.askQuestion('문제','O','해설','ox');assert.equal(s.S.game.answer,null);assert.equal(s.S.game.exp,'');
  s.ctx.teacherTick();assert.equal(s.S.game.phase,'question');finish(s);
  assert.equal(s.S.game.phase,'reveal');assert.equal(s.S.game.answer,'O');assert.equal(s.S.game.exp,'해설');assert.equal(s.S.game.out.p2,1);
  const n=s.wire.length;s.ctx.teacherTick();assert.equal(s.wire.length,n);
});
test('auto multiple choice uses preset choice; mode changes only affect next question',()=>{
  const s=setup();s.S.players.set('p1',{id:'p1',x:900,y:390});s.S.players.set('p2',{id:'p2',x:380,y:390});
  s.ctx.askQuestion('선택 문제','2','보기 해설','mc',['a','b','c','d']);s.controls.sJudgeMode.value='manual';finish(s);
  assert.equal(s.S.game.answer,'2');assert.equal(s.S.game.exp,'보기 해설');assert.equal(s.S.game.out.p2,1);
});
test('manual mode preserves teacher answer selection',()=>{
  const s=setup('manual');s.ctx.askQuestion('수동','X','설명','ox');finish(s);assert.equal(s.S.game.phase,'locked');s.ctx.judge('X');assert.equal(s.S.game.answer,'X');
});
test('auto rejects missing/invalid preset answer without changing active question',()=>{
  for(const [type,a] of [['ox',undefined],['ox','1'],['mc','5']]){
    const s=setup();const before=s.S.game;s.ctx.askQuestion('오류',a,'',type,type==='mc'?['a','b','c','d']:[]);
    assert.equal(s.S.game,before);assert.equal(s.S.pending,null);assert.equal(s.S.usedQ.size,0);assert(s.toasts.length);
  }
});
test('stale private pending answer cannot judge a different round',()=>{
  const s=setup();s.ctx.askQuestion('문제','O','','ox');s.S.game={...s.S.game,phase:'locked',round:s.S.game.round+1};s.ctx.teacherTick();assert.equal(s.S.game.phase,'locked');
});
test('Space triggers jump once; typing fields do not trigger actions',()=>{
  const s=setup('manual');const event={key:' ',code:'Space',repeat:false,target:{matches:()=>false},preventDefault(){}};
  s.events.keydown(event);assert.equal(s.patches.length,1);assert.equal(s.patches[0].e,'jump');
  s.advance(1000);s.events.keydown({...event,repeat:true});assert.equal(s.patches.length,1);
  s.events.keydown({...event,target:{matches:()=>true}});assert.equal(s.patches.length,1);
});
test('wave/jump use shared network action and cooldown; invalid action is ignored',()=>{
  const s=setup();s.ctx.doEmote('wave');assert.equal(s.patches[0].e,'wave');s.ctx.doEmote('jump');assert.equal(s.patches.length,1);
  s.advance(701);s.ctx.doEmote('jump');assert.equal(s.patches[1].e,'jump');s.advance(701);s.ctx.doEmote('invalid');s.ctx.doEmote('__proto__');assert.equal(s.patches.length,2);
});
test('existing jump and wave visibly animate body and arm transforms',()=>{
  const s=setup();Object.assign(s.ctx,{NOW:()=>s.ctx.performance.now(),hash:()=>0,X3:x=>x,Z3:y=>y,groundH:()=>0,setTag(){},getBubble:()=>({})});
  vm.runInContext(part('function animChar(','const teacherNPC'),s.ctx);
  const v={ang:0,root:{position:{set(){}}},body:{position:{},rotation:{}},upper:{rotation:{}},legL:{rotation:{}},legR:{rotation:{}},armL:{rotation:{set(){}},pom:{}},armR:{rotation:{set(x,y,z){this.z=z}},pom:{}},band:{},crown:{},tag:{position:{},renderOrder:10},bubble:{material:{},scale:{set(){}},position:{}}};
  s.S.game={...s.S.game,out:{},winnerIds:{}};
  s.ctx.doEmote('jump');s.advance(200);s.ctx.animChar(s.S.me,v,.016,0,true);assert(v.body.position.y>1);
  s.advance(701);s.ctx.doEmote('wave');s.advance(200);s.ctx.animChar(s.S.me,v,.016,0,true);assert(v.armR.rotation.z>2);
});
test('recovery protects survivors, excludes late arrivals and admits correct answers only',()=>{
 const s=setup(),g=s.S.game;
 g.out={b:1,c:1,d:1};g.late={d:1};
 for(const [id,x] of [['a',900],['b',380],['c',900],['d',380]])s.S.players.set(id,{id,n:id,x,y:500});
 s.controls.recoveryNext={checked:true};
 s.ctx.askQuestion('복귀','O','','ox');
 assert.deepEqual(Object.keys(s.S.game.recovery),['b','c']);
 finish(s);
 assert.deepEqual(Object.keys(s.S.game.out).sort(),['c','d']);
 assert.equal(s.S.game.survivors,2);
 assert.equal(s.S.game.autoEndAt,0);
});
test('student joins skip seat limits while teacher seats remain exclusive and reusable',async()=>{
 const db=new Map(),disconnect=new Map();
 const D={ref:(_,key)=>key,child:(r,id)=>r+'/'+id,get:async()=>{},
 onDisconnect:key=>({remove:async()=>disconnect.set(key,true),cancel:async()=>disconnect.delete(key)}),
 runTransaction:async(key,change)=>{
   const value=change(db.get(key));
   if(value)db.set(key,value);
   return {committed:!!value};
 }};
 const reserve=part('  async function reserve(group)','  return {\n    reserve,');
 let i=0;
 const join=group=>vm.runInNewContext(reserve+';reserve(group)',{D,group,db,HOST_NAMES:{teacher:'교사',admin:'관리자'},base:'test',token:'u'+(++i)});
 for(const group of [...Array.from({length:14},(_,n)=>String(n+1)),'teacher','admin']){
   const r=await Promise.allSettled([join(group),join(group),join(group)]);
   assert.equal(r.filter(x=>x.status==='fulfilled').length,['teacher','admin'].includes(group)?1:3);
 }
 assert.deepEqual([...db.keys()],['test/seats/teacher','test/seats/admin']);
 assert.equal(disconnect.size,2);
 db.delete('test/seats/teacher');
 await join('teacher');
});

test('class totals count connected students by class and exclude the teacher and bots',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(part('const CLASS_NUMBERS','setInterval(() => {\n  if (!S.net) return;'),ctx);
  assert.equal(typeof ctx.countPlayerClasses,'function');
  const counts=ctx.countPlayerClasses(new Map([
    ['teacher',{n:'7반 교사'}],['admin',{n:'7반 관리자'}],['a',{n:'7반 학생'}],['b',{n:'7반 학생'}],
    ['c',{n:'14반 학생'}],['d',{n:'15반 학생'}],['bot1',{n:'2반 테스트',b:1}]
  ]));
  assert.equal(counts.length,14);
  assert.equal(counts[0],0);
  assert.equal(counts[1],0);
  assert.equal(counts[6],2);
  assert.equal(counts[13],1);
});

test('only operators can toggle a connected student by ID, including across matching names',()=>{
  const controls={};
  const S={role:'teacher',id:'teacher',owned:new Set(),players:new Map([
    ['one',{id:'one',n:'7반 합성'}],['two',{id:'two',n:'7반 합성'}],['bot',{id:'bot',n:'연습',b:1}]
  ]),game:{phase:'lobby',out:{}}};
  const ctx=vm.createContext({S,document:{activeElement:null},HOST_NAMES:{teacher:'선생님',admin:'관리자'},esc:String,COLORS:['blue'],
    $:id=>controls[id]??={hidden:false,querySelectorAll:()=>[]}});
  vm.runInContext(part('/* ---------- 참석자 명단 ---------- */','/* ---------- 나가기 · 방 닫기 ---------- */')+
    part('function removePlayer(','function teleport('),ctx);
  ctx.toggleStudentHighlight('one');
  assert.equal(S.highlightedStudentId,'one');
  assert.match(controls.rAlive.innerHTML,/data-highlight-student="one"[^>]*aria-pressed="true"/);
  assert.match(controls.rAlive.innerHTML,/data-highlight-student="two"[^>]*aria-pressed="false"/);
  ctx.toggleStudentHighlight('bot');
  assert.equal(S.highlightedStudentId,'one');
  S.id='admin';
  ctx.toggleStudentHighlight('two');
  assert.equal(S.highlightedStudentId,'two');
  ctx.toggleStudentHighlight('two');
  assert.equal(S.highlightedStudentId,null);
  ctx.toggleStudentHighlight('one');
  ctx.onPlayer('one',null);
  assert.equal(S.highlightedStudentId,null);
  S.role='student';
  S.id='two';
  ctx.toggleStudentHighlight('two');
  assert.equal(S.highlightedStudentId,null);
  ctx.renderRoster();
  assert.doesNotMatch(controls.rAlive.innerHTML,/data-highlight-student/);
});

test('roster highlight preserves keyboard focus across changes and releases pointer focus',()=>{
  const document={activeElement:null};
  const S={role:'teacher',id:'teacher',players:new Map([
    ['one',{id:'one',n:'7반 합성'}],['two',{id:'two',n:'7반 합성'}]
  ]),game:{phase:'lobby',out:{}}};
  const controls={};
  const makeButton=id=>({
    dataset:{highlightStudent:id},
    closest(){return this;},
    focus(){document.activeElement=this;},
    blur(){document.activeElement=null;}
  });
  let buttons;
  const renderButtons=html=>{
    document.activeElement=null;
    buttons=Object.fromEntries([...html.matchAll(/data-highlight-student="([^"]+)"/g)]
      .map(match=>[match[1],makeButton(match[1])]));
  };
  controls.roster={hidden:false,querySelector:selector=>buttons[selector.split('"')[1]]};
  controls.rAlive={set innerHTML(html){renderButtons(html);}};
  const ctx=vm.createContext({S,document,CSS:{escape:String},HOST_NAMES:{teacher:'선생님'},
    esc:String,COLORS:['blue'],$:id=>controls[id]??={}});
  vm.runInContext(part('/* ---------- 참석자 명단 ---------- */','/* ---------- 나가기 · 방 닫기 ---------- */'),ctx);
  ctx.renderRoster();
  buttons.one.focus();
  controls.roster.onclick({target:buttons.one,detail:1});
  assert.equal(S.highlightedStudentId,'one');
  assert.equal(document.activeElement,null);

  buttons.one.focus();
  controls.roster.onclick({target:buttons.one,detail:0});
  assert.equal(S.highlightedStudentId,null);
  assert.equal(document.activeElement,buttons.one);

  S.players.delete('two');
  ctx.renderRoster();
  assert.equal(document.activeElement,buttons.one);
});

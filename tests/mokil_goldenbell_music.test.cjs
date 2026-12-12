const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function setup(){
 const controls={},values={},S={mute:false,net:{},role:'teacher',game:{phase:'lobby'}};
 class Audio{constructor(){this.paused=true;this.src='';this.currentTime=0;this.loads=0;this.plays=0}load(){this.loads++}play(){this.paused=false;this.plays++;return Promise.resolve()}pause(){this.paused=true}}
 const ctx=vm.createContext({S,Audio,$:id=>controls[id]??={value:'',style:{},textContent:'',innerHTML:''},localStorage:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v},esc:String});
 const start=html.indexOf('const MUSIC_TRACKS ='),end=html.indexOf('/* =========================================================\n   3D 렌더링',start);
 if(start<0)throw Error('10곡 재생 목록이 아직 없음');
 vm.runInContext(html.slice(start,end)+'\nthis.music={BGM,MUSIC_TRACKS};',ctx);
 return {ctx,controls,values,S,...ctx.music};
}
test('10 credited tracks exist, playback is lazy, ending advances and wraps',async()=>{
 const s=setup();assert.equal(s.MUSIC_TRACKS.length,10);assert.equal(s.BGM.audio,null);
 s.ctx.bgmInit();assert.equal(s.BGM.audio.paused,false);assert.equal(s.BGM.audio.loads,1);
 s.BGM.audio.onended();assert.equal(s.BGM.index,1);
 s.ctx.bgmChoose(9);s.BGM.audio.onended();assert.equal(s.BGM.index,0);
 for(const t of s.MUSIC_TRACKS){assert.match(t.source,/^https:\/\/incompetech.com\//);assert(fs.existsSync(path.join(__dirname,'..',t.src)))}
});
test('off, mute and zero volume pause; resume preserves position and volume',()=>{
 const s=setup();s.ctx.bgmInit();s.BGM.audio.currentTime=12;
 s.ctx.setBgm(false);assert(s.BGM.audio.paused);s.ctx.setBgm(true);assert.equal(s.BGM.audio.currentTime,12);
 s.S.mute=true;s.ctx.bgmApplyVolume();assert(s.BGM.audio.paused);
 s.S.mute=false;s.ctx.bgmApplyVolume();assert(!s.BGM.audio.paused);
 s.controls.musicVolume.value='0';s.controls.musicVolume.oninput();assert(s.BGM.audio.paused);
 s.controls.musicVolume.value='35';s.controls.musicVolume.oninput();assert.equal(s.BGM.audio.volume,.35);
});
test('student default off does not load audio; errors stop instead of retrying forever',()=>{
 const s=setup();s.S.role='student';s.ctx.setBgm(false);s.ctx.bgmInit();assert.equal(s.BGM.audio,null);
 s.ctx.setBgm(true);s.BGM.audio.onerror();assert.equal(s.BGM.on,false);assert(s.BGM.audio.paused);assert.match(s.controls.musicStatus.textContent,/불러오지 못/);
});
test('autoplay rejection is explained; stale rejection cannot overwrite a newer selection',async()=>{
 const s=setup();s.ctx.bgmInit();let reject;
 s.BGM.audio.play=()=>new Promise((_,r)=>reject=r);s.ctx.bgmApplyVolume();const oldReject=reject;
 s.BGM.audio.play=()=>Promise.resolve();s.ctx.bgmChoose(2);oldReject(Error('blocked'));await Promise.resolve();await Promise.resolve();assert.doesNotMatch(s.controls.musicStatus.textContent,/눌러/);
 s.BGM.audio.play=()=>Promise.reject(Error('blocked'));s.ctx.bgmApplyVolume();await Promise.resolve();await Promise.resolve();assert.match(s.controls.musicStatus.textContent,/눌러/);
});

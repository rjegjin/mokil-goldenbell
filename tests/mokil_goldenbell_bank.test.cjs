const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
const header = '유형,문제,보기1,보기2,보기3,보기4,정답,해설';
function setup(){
  const elements = {bankCsv:{},bankStatus:{}}, data = new Map();
  const ctx = vm.createContext({S:{myBank:[], usedQ:new Set()}, localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}, $:id=>elements[id] ||= {}, renderBank(){}, esc:s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;'), TextDecoder, Blob, URL});
  const source = html.slice(html.indexOf('const BANK_KEY'), html.indexOf('const optInputs'));
  vm.runInContext(source, ctx);
  return {ctx, elements, data, parse:s=>ctx.parseBankCsv(s)};
}
test('CSV handles BOM, CRLF, blank lines, quotes and multiline cells',()=>{
  const {parse} = setup();
  const bank = parse('\ufeff'+header+'\r\n\r\nOX,"빛, ""진공""\r\n문제",,,,,O,\r\nmc,별?,a,b,c,d,1,해설');
  assert.equal(bank.length,2); assert.equal(bank[0].q,'빛, "진공"\n문제'); assert.equal(bank[1].o.length,4); assert.equal(bank[1].a,'1');
});
test('CSV rejects invalid fields with physical row numbers',()=>{
  const {parse} = setup();
  for(const row of ['OX,문제,,,,,Z,','mc,문제,a,b,,d,1,','OX,,,,,,O,','OX,문제,a,,,,O,','OX,문제,,,,,O,추가,열']) assert.throws(()=>parse(header+'\n\n'+row),/CSV 3행/);
  for(const s of ['',header,header.replace('유형','종류')+'\nOX,문제,,,,,O,']) assert.throws(()=>parse(s));
  assert.throws(()=>parse(header+'\nOX,"안 닫힘,,,,,O,'),/CSV 2행/);
  assert.throws(()=>parse(header+'\nOX,"문제"오류,,,,,O,'),/CSV 2행/);
});
test('upload commits only after valid parse and successful storage; reload validates',async()=>{
  const {ctx,elements,data} = setup();
  const old = [{t:'ox',q:'기존',a:'X',e:''}]; ctx.S.myBank = old; ctx.S.draft = old[0]; ctx.S.usedQ.add('기존');
  elements.bankCsv.files=[{name:'bad.csv',arrayBuffer:async()=>new TextEncoder().encode(header+'\nOX,문제,,,,,Z,').buffer}];
  await elements.bankImport.onclick(); assert.equal(ctx.S.myBank,old); assert.match(elements.bankStatus.textContent,/2행/);
  elements.bankCsv.files=[{name:'ok.csv',arrayBuffer:async()=>new TextEncoder().encode(header+'\nOX,새 문제,,,,,O,').buffer}];
  const save=ctx.localStorage.setItem; ctx.localStorage.setItem=()=>{throw Error('저장 공간 부족')};
  await elements.bankImport.onclick(); assert.equal(ctx.S.myBank,old);
  await elements.bankApply.onclick(); assert.equal(ctx.S.myBank,old); assert.equal(ctx.S.draft,old[0]); assert.equal(ctx.S.usedQ.size,1);
  ctx.localStorage.setItem=save; await elements.bankApply.onclick(); assert.equal(ctx.S.myBank[0].q,'새 문제'); assert.equal(ctx.S.qPage,0); assert.equal(ctx.S.draft,null); assert.equal(ctx.S.usedQ.size,0);
  ctx.S.myBank=[]; ctx.loadMyBank(); assert.equal(ctx.S.myBank[0].q,'새 문제');
  for(const value of ['{}','[null]','[{"t":"mc","q":"q","a":"1","e":"","o":["a"]}]']){data.set('mokil_goldenbell_bank_v1',value);ctx.loadMyBank();assert.equal(ctx.S.myBank.length,0);}
});
test('render keeps six-item pages, answer hiding and HTML escaping',()=>{
  const {ctx,elements} = setup();
  elements.sHide={checked:false}; elements.myCount={}; elements.pgInfo={}; elements.qlist={};
  Object.assign(ctx,{clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),ZLBL:{O:'O',X:'X',1:'①',2:'②',3:'③',4:'④'}});
  vm.runInContext(html.slice(html.indexOf('function renderBank(){'),html.indexOf('// 탭 전환')),ctx);
  ctx.S.myBank=Array.from({length:7},(_,i)=>({t:'mc',q:'<img onerror="bad">'+i,o:['<b>','b','c','d'],a:'1',e:'<script>bad</script>'}));
  ctx.renderBank(); assert.equal(elements.pgInfo.textContent,'1 / 2'); assert.equal((elements.qlist.innerHTML.match(/class="qi /g)||[]).length,6);
  assert(!elements.qlist.innerHTML.includes('<img')); assert(!elements.qlist.innerHTML.includes('<script>'));assert(elements.qlist.innerHTML.includes('&lt;b&gt;'));
  elements.sHide.checked=true;ctx.renderBank();assert(!elements.qlist.innerHTML.includes('bad&lt;/script&gt;'));assert(elements.qlist.innerHTML.includes('>?</span>'));
  ctx.S.qPage=1;ctx.renderBank();assert.equal(elements.pgInfo.textContent,'2 / 2');assert.equal((elements.qlist.innerHTML.match(/class="qi /g)||[]).length,1);
});

test('preview is explicit, cancellable and invalidated by file changes',async()=>{
  const {ctx,elements,data}=setup();
  ctx.S.myBank=[{t:'ox',q:'기존',a:'X',e:''}];
  elements.bankCsv.files=[{name:'<img>.csv',arrayBuffer:async()=>new TextEncoder().encode(header+'\nOX,<script>문제</script>,,,,,O,비밀').buffer}];
  await elements.bankImport.onclick();
  assert.equal(ctx.S.myBank[0].q,'기존'); assert.equal(data.size,0);
  assert.equal(elements.bankPreview.hidden,false);assert(!elements.bankPreviewList.innerHTML.includes('<script>'));
  assert.match(elements.bankPreviewSummary.textContent,/O.X 1개/);
  elements.bankCancel.onclick();await elements.bankApply.onclick();assert.equal(data.size,0);
  await elements.bankImport.onclick(); elements.bankCsv.onchange(); await elements.bankApply.onclick();assert.equal(data.size,0);
});
test('export CSV round trips commas, quotes, line breaks and empty explanations; samples parse',()=>{
  const {ctx,parse}=setup();
  const bank=[{t:'ox',q:'빛, "진공"\n문제',a:'O',e:''},{t:'mc',q:'보기?',o:['a,b','"인용"','두\n줄','d'],a:'2',e:'해설'}];
  assert.equal(JSON.stringify(parse(ctx.bankToCsv(bank))),JSON.stringify(bank));
  const samples=vm.runInContext('parseBankCsv(BANK_TEMPLATE)',ctx);
  assert(samples.length>=6);assert(samples.some(q=>q.t==='ox'));assert(samples.some(q=>q.t==='mc'));
});

test('standalone sample matches the downloadable template and includes UTF-8 BOM',()=>{
  const {ctx}=setup();
  const bytes=fs.readFileSync(require('node:path').join(__dirname,'../samples/mokil_goldenbell_sample.csv'));
  assert.deepEqual([...bytes.subarray(0,3)],[239,187,191]);
  assert.equal(bytes.toString('utf8').slice(1),vm.runInContext('BANK_TEMPLATE',ctx));
});

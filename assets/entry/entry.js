// Presentation only: observe existing entry state; never call a network or game API.
(() => {
  const root=document.getElementById('join');
  const get=id=>document.getElementById(id);
  const labels=['빨강','주황','노랑','초록','청록','파랑','보라','분홍','회색','갈색'];
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  const attr=(el,key,value)=>{if(el.getAttribute(key)!==value)el.setAttribute(key,value);};
  function sync(){
    const busy=get('goS').disabled || get('goT').disabled;
    attr(root,'aria-busy',String(busy && !root.hidden));
    for(const id of ['tabS','tabT']){const b=get(id);attr(b,'aria-pressed',String(b.classList.contains('on')));if(b.disabled!==busy)b.disabled=busy;}
    get('colors').querySelectorAll('button').forEach((b,i)=>{attr(b,'aria-label',`캐릭터 색: ${labels[i] || i+1}`);attr(b,'aria-pressed',String(b.classList.contains('on')));attr(b,'type','button');});
    for(const [id,label] of [['goS','운동장으로 입장!'],['goT','교사로 입장']]){
      const b=get(id);attr(b,'aria-busy',String(b.disabled));
      if(b.disabled)text(b,'연결 중…');else if(b.textContent.includes('🏃') || b.textContent.includes('👩'))text(b,label+' →');
    }
    text(get('entryStatus'),busy && !root.hidden?'연결을 요청하고 있습니다. 잠시 기다려 주세요.':'');
    const mode=get('modeInfo').firstChild;
    if(mode?.nodeType===Node.TEXT_NODE){const value=mode.textContent.replace(/^[^\p{L}\p{N}<]+/u,'');if(mode.textContent!==value)mode.textContent=value;}
  }
  new MutationObserver(sync).observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','disabled','hidden']});
  sync();
})();

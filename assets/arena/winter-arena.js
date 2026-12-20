/* PHASE03 ARENA START */
function winterTreePositions(){const p=[];for(const x of [-36,36])for(const z of [-8,2,12,22])p.push([x,z]);return p.concat([[-26,24],[26,24]]);}
// Seeds describe a screen-space weather layer, not game/world positions.
function winterSnowSeeds(count=96){let seed=2026;const random=()=>((seed=seed*16807%2147483647)/2147483647);return Array.from({length:count},()=>[random(),random(),random(),random()]);}

function createWinterArena(THREE,scene,renderer,boardTexture,root){
  const legacy=[...scene.children],original={background:scene.background,fog:scene.fog};
  const lights=legacy.filter(o=>o.isLight).map(o=>({node:o,color:o.color.clone(),ground:o.groundColor?.clone(),intensity:o.intensity}));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),toggle=document.getElementById('arenaSnowToggle');
  let manualMotion=false,wasReduced=reduced.matches;
  if(toggle)toggle.onchange=()=>{
    manualMotion=reduced.matches&&toggle.checked;
    root.dataset.arenaSnow=toggle.checked?'on':'off';
  };
  // Christmas / default theme switch: per device, remembered in this browser.
  const themeToggle=document.getElementById('arenaThemeToggle');
  try{const saved=localStorage.getItem('gbTheme');if(saved==='default'||saved==='christmas')root.dataset.theme=saved;}catch{}
  if(themeToggle){themeToggle.checked=root.dataset.theme==='christmas';themeToggle.onchange=()=>{root.dataset.theme=themeToggle.checked?'christmas':'default';try{localStorage.setItem('gbTheme',root.dataset.theme)}catch{}sync();};}
  const materials=new Set(),geometries=new Set(),textures=new Set(),swaps=new Map(),visibility=new Map();
  let group=null,snow=null,active=false,disposed=false,lastSnow=false,defaultSynced=false,lastSnowTime=null,snowTime=0;
  const ownGeometry=g=>(geometries.add(g),g),ownMaterial=m=>(materials.add(m),m),ownTexture=t=>(textures.add(t),t);
  function swap(node,material){if(!swaps.has(node))swaps.set(node,node.material);node.material=material;}
  function paint(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=ownTexture(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;return t;}
  let celebrate=null;
  function build(){
    const style=getComputedStyle(root),token=(name,fallback)=>style.getPropertyValue(name).trim()||fallback;
    const C={forest:token('--arena-bg','#102A25'),surface:token('--arena-surface','#1B3932'),gold:token('--arena-gold','#E7C77B'),snow:token('--arena-text','#F5F1E8'),night:token('--arena-season-night','#18242F')};
    group=new THREE.Group();group.name='winter-arena-decoration';group.userData.winterDecoration=true;scene.add(group);
    const matte=color=>ownMaterial(new THREE.MeshLambertMaterial({color,flatShading:true}));
    const forest=matte(C.forest),surface=matte(C.surface),night=matte(C.night),snowM=matte(C.snow),gold=ownMaterial(new THREE.MeshBasicMaterial({color:C.gold,toneMapped:false})),trunk=matte('#594A38');
    const tint=new Map([['f3e6c8',forest],['e9d8b4',surface],['b4532a',gold],['94a3b8',night],['fbfaf7',snowM]]);
    for(const node of legacy){
      if(node.isGroup && node.children.length===2 && node.children[0].geometry?.type==='CylinderGeometry' && node.children[1].geometry?.type==='IcosahedronGeometry'){visibility.set(node,node.visible);node.visible=false;}
      if(node.isGroup && node.children.length>2)node.traverse(o=>{const m=o.material;if(m?.color&&!m.map&&tint.has(m.color.getHexString()))swap(o,tint.get(m.color.getHexString()));});
      if(node.isMesh && node.geometry.type==='PlaneGeometry' && node.geometry.parameters.width===400)swap(node,snowM);
      if(node.isMesh && node.geometry.type==='IcosahedronGeometry')swap(node,night);
    }
    scene.background=paint(4,128,c=>{const gradient=c.createLinearGradient(0,0,0,128);gradient.addColorStop(0,'#0D1823');gradient.addColorStop(.6,C.night);gradient.addColorStop(1,C.forest);c.fillStyle=gradient;c.fillRect(0,0,4,128);});
    scene.fog=original.fog?.clone()||null;if(scene.fog)scene.fog.color.set(C.night);
    for(const l of lights){if(l.node.isHemisphereLight){l.node.color.set('#DCE8F0');l.node.groundColor.set('#77998A');l.node.intensity=1.65;}else if(l.node.isDirectionalLight){l.node.color.set('#E7EDF5');l.node.intensity=1.25;}}
    const box=ownGeometry(new THREE.BoxGeometry(1,1,1)),cone=ownGeometry(new THREE.ConeGeometry(1,1,6)),cylinder=ownGeometry(new THREE.CylinderGeometry(.18,.24,1,6)),bulb=ownGeometry(new THREE.SphereGeometry(.105,6,4));
    function batch(geometry,material,instances,name){const m=new THREE.InstancedMesh(geometry,material,instances.length),transform=new THREE.Object3D();m.name=name;for(const [i,p]of instances.entries()){transform.position.set(p[0],p[1],p[2]);transform.scale.set(p[3]??1,p[4]??1,p[5]??1);transform.rotation.set(0,0,0);transform.updateMatrix();m.setMatrixAt(i,transform.matrix);}m.instanceMatrix.needsUpdate=true;group.add(m);return m;}
    const bases=winterTreePositions(),leaves=[],caps=[];
    for(const [x,z]of bases)for(const [y,r,h]of [[2.2,1.8,2.8],[3.6,1.3,2.4],[4.8,.85,2]]){leaves.push([x,y,z,r,h,r]);caps.push([x,y+h*.24,z,r*.57,h*.52,r*.57]);}
    batch(cylinder,trunk,bases.map(([x,z])=>[x,.65,z,1,1.3,1]),'shared-trunks');batch(cone,forest,leaves,'instanced-conifers');batch(cone,snowM,caps,'instanced-snow-caps');
    const snowBoxes=[[0,15.57,-19.8,70,.035,9],[0,11.52,-35.3,16.6,.035,22.6]];
    for(const [z,h]of [[11.4,.4],[12.8,.8],[14.2,1.2]])snowBoxes.push([0,h+.002,z,61,.004,1.4]);
    batch(box,snowM,snowBoxes,'roof-and-stand-snow');
    const bulbs=[];for(let x=-32;x<=32;x+=2)bulbs.push([x,15.75,-14.75]);for(let x=-30;x<=30;x+=3)bulbs.push([x,1.85,17.2]);batch(bulb,gold,bulbs,'unlit-bulbs-no-light-sources');
    const lines=ownGeometry(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-32,15.75,-14.75),new THREE.Vector3(32,15.75,-14.75),new THREE.Vector3(-30,1.85,17.2),new THREE.Vector3(30,1.85,17.2)]));group.add(new THREE.LineSegments(lines,ownMaterial(new THREE.LineBasicMaterial({color:C.gold}))));
    // Bell stays in front of the building, before the movable field boundary (y < 284).
    const profile=[[.85,0],[1,.12],[.78,.3],[.58,1.2],[.38,1.5],[.12,1.58]].map(([r,y])=>new THREE.Vector2(r,y));
    const bellMetal=ownMaterial(new THREE.MeshLambertMaterial({color:C.gold,emissive:'#302510',flatShading:true}));
    const bell=new THREE.Mesh(ownGeometry(new THREE.LatheGeometry(profile,12)),bellMetal);bell.position.set(-12,8.6,-13.1);bell.scale.setScalar(1.25);group.add(bell);
    const clapper=new THREE.Mesh(bulb,bellMetal);clapper.position.set(-12,8.55,-13.1);clapper.scale.setScalar(2);group.add(clapper);
    batch(box,gold,[[-12,10.75,-13.8,.12,.12,1.4],[-12,10.65,-13.1,.1,.45,.1]],'bell-support');
    const pivot=new THREE.Group();pivot.name='victory-bell';pivot.position.set(-12,10.55,-13.1);
    group.add(pivot);
    for(const part of [bell,clapper]){
      part.position.sub(pivot.position);
      pivot.add(part);
    }
    const brand=paint(1024,256,c=>{c.scale(2,2);c.fillStyle=C.night;c.fillRect(0,0,512,128);c.strokeStyle=C.gold;c.lineWidth=3;c.strokeRect(6,6,500,116);c.textAlign='center';c.fillStyle=C.gold;c.font='700 44px "Barlow Condensed",Arial,sans-serif';c.fillText('MOKIL ARENA',330,61);c.fillStyle=C.snow;c.font='600 18px Arial,sans-serif';c.fillText('CHRISTMAS EDITION 2026',330,102);});
    const ctx=brand.image.getContext('2d');
    const originalSign=ctx.getImageData(0,0,1024,256);
    pivot.userData.caption='';
    celebrate=(name,seconds)=>{
      if(pivot.userData.caption!==name){
        pivot.userData.caption=name;
        if(!name)ctx.putImageData(originalSign,0,0);
        else{
          ctx.fillStyle=C.forest;ctx.fillRect(0,0,512,128);
          ctx.strokeStyle=C.gold;ctx.lineWidth=3;ctx.strokeRect(5,5,502,118);
          ctx.fillStyle=C.gold;ctx.font='bold 18px Arial,sans-serif';
          ctx.fillText('★  GOLDEN BELL  ★',323,36);
          ctx.fillStyle=C.snow;ctx.font='900 44px sans-serif';
          ctx.fillText(name,323,83,320);
          ctx.fillStyle=C.gold;ctx.font='bold 15px sans-serif';ctx.fillText('목일중 골든벨 우승',323,110);
        }
        brand.needsUpdate=true;
      }
      const swing=name&&!reduced.matches?Math.max(0,1-seconds/5):0;
      pivot.rotation.z=.48*swing*Math.sin(seconds*8);
      clapper.position.x=.45*swing*Math.sin(seconds*8-1);
    };
    const boardMaterial=ownMaterial(new THREE.MeshBasicMaterial({map:brand,toneMapped:false}));for(const node of legacy)if(node.isMesh && node.material?.map===boardTexture)swap(node,boardMaterial);
    const seeds=winterSnowSeeds(128),flakes=ownGeometry(new THREE.BufferGeometry());
    flakes.setAttribute('position',new THREE.Float32BufferAttribute(seeds.flatMap(p=>p.slice(0,3)),3));
    flakes.setAttribute('aSize',new THREE.Float32BufferAttribute(seeds.map(p=>p[3]),1));
    const snowMaterial=ownMaterial(new THREE.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
      uniforms:{uTime:{value:0},uScale:{value:1},uPixelRatio:{value:renderer.getPixelRatio()},uColor:{value:new THREE.Color(C.snow)}},
      vertexShader:`attribute float aSize;
        uniform float uScale; uniform float uTime; uniform float uPixelRatio; varying float vAlpha;
        void main(){
          float y=1.15-mod(position.y*2.30+uTime*(0.22+position.z*0.16),2.30);
          // Wrap outside the viewport so gusts never teleport across visible play.
          float wind=uTime*(0.025+position.z*0.025)+(0.12+aSize*0.10)*sin(uTime*(0.7+position.z*0.3)+position.y*6.283185);
          float x=1.20-mod(1.20-(position.x*2.20-1.10+wind),2.40);
          gl_Position=vec4(x,y,0.0,1.0);
          gl_PointSize=(3.0+aSize*4.0)*uPixelRatio*uScale;
          vAlpha=0.60+aSize*0.25;
        }`,
      fragmentShader:`uniform vec3 uColor; varying float vAlpha;
        void main(){
          float alpha=(1.0-smoothstep(0.15,0.5,length(gl_PointCoord-0.5)))*vAlpha;
          gl_FragColor=vec4(uColor,alpha);
          #include <colorspace_fragment>
        }`
    }));
    snow=new THREE.Points(flakes,snowMaterial);snow.name='optional-snowfall';snow.frustumCulled=false;snow.renderOrder=10;snow.visible=false;group.add(snow);
    group.traverse(o=>{o.userData.winterDecoration=true;o.castShadow=false;o.receiveShadow=false;o.raycast=()=>{};});
    active=true;renderer.shadowMap.needsUpdate=true;
  }
  function restore(){
    celebrate=null;
    for(const [node,material]of swaps)node.material=material;swaps.clear();for(const [node,visible]of visibility)node.visible=visible;visibility.clear();
    scene.background=original.background;scene.fog=original.fog;for(const l of lights){l.node.color.copy(l.color);if(l.ground)l.node.groundColor.copy(l.ground);l.node.intensity=l.intensity;}
    if(group){scene.remove(group);group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});group.clear();}
    for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();textures.clear();materials.clear();geometries.clear();group=null;snow=null;active=false;lastSnow=false;lastSnowTime=null;snowTime=0;renderer.shadowMap.needsUpdate=true;
  }
  function sync(t){
    if(disposed)return;const want=root.dataset.theme==='christmas';if(!want&&!active&&defaultSynced)return;
    if(want&&!active)build();if(!want&&active)restore();
    if(wasReduced!==reduced.matches||!active)manualMotion=false;
    wasReduced=reduced.matches;
    const show=active&&root.dataset.arenaSnow!=='off'&&(!wasReduced||manualMotion);
    if(snow&&show!==lastSnow){snow.visible=show;lastSnow=show;}
    if(!show)lastSnowTime=null;
    else {
      const width=renderer.domElement.clientWidth||innerWidth;
      const scale=Math.min(2.15,Math.max(1,width/800));
      snow.geometry.setDrawRange(0,width>=1024?128:96);
      snow.material.uniforms.uScale.value=scale;
      if(Number.isFinite(t)&&lastSnowTime!==null)snowTime+=Math.min(.6,Math.max(0,(t-lastSnowTime)/1000));
      if(Number.isFinite(t))lastSnowTime=t;
      snow.material.uniforms.uTime.value=snowTime;
      snow.material.uniforms.uPixelRatio.value=renderer.getPixelRatio();
    }
    if(toggle){const disabled=!want;if(toggle.disabled!==disabled)toggle.disabled=disabled;if(toggle.checked!==show)toggle.checked=show;const title=!want?'크리스마스 테마에서 사용':reduced.matches&&!show?'동작 감소로 기본 꺼짐 · 직접 켤 수 있습니다':'눈이 천천히 흩날리도록 켜기/끄기';if(toggle.title!==title)toggle.title=title;}
    defaultSynced=!want;
  }
  function dispose(){if(disposed)return;if(active)restore();disposed=true;if(toggle){toggle.onchange=null;toggle.checked=false;toggle.disabled=true;}if(themeToggle)themeToggle.onchange=null;window.removeEventListener('pagehide',onPageHide);}
  function onPageHide(e){if(!e.persisted)dispose();}window.addEventListener('pagehide',onPageHide);
  return {sync,dispose,celebrate:(name,seconds)=>celebrate?.(name,seconds),inspect:()=>({active,disposed,snowEnabled:lastSnow,particles:lastSnow?snow.geometry.drawRange.count:0,geometries:geometries.size,materials:materials.size,textures:textures.size,group,originalBackground:original.background,originalFog:original.fog})};
}
/* PHASE03 ARENA END */

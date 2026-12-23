"""Generate common HUD and guarded canvas repainting; preserve gameplay and transport logic."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1];a=root/'assets/hud'
css=(a/'hud.css').read_text();markup=(a/'hud.html').read_text();code=(a/'hud.js').read_text()
logos=''.join((root/'assets/entry'/f).read_text().replace('<svg ',f'<svg class="{cls}" ',1) for f,cls in [('logo.svg','entry-logo-base'),('logo-christmas.svg','entry-logo-season')])
markup=markup.replace('__LOGOS__',logos)
for file,transport in [('index.html','firebase'),('full-sync-70/index.html','websocket')]:
 p=root/file;s=p.read_text()
 s=re.sub(r'// Teacher-local playlist\.[\s\S]*?(?=/\* ---------- 메인 루프 ---------- \*/)','',s)
 s=re.sub(r'<style id="phase02-hud">[\s\S]*?</style>\n?', '',s)
 s=s.replace('</head>','<style id="phase02-hud">\n'+css+'</style>\n</head>',1)
 s=re.sub(r'<!-- PHASE02 HUD MARKUP START -->[\s\S]*?<!-- PHASE02 HUD MARKUP END -->\n?', '',s)
 s=re.sub(r'(<canvas id="cv"></canvas>)\s*(?=<div id="hud")',r'\1\n  ',s)
 s=s.replace('<canvas id="cv"></canvas>','<canvas id="cv"></canvas>\n'+markup.rstrip(),1)
 s=re.sub(r'  <div id="qbar" hidden><span id="qbNum">Q1</span><span id="qbText"></span><span id="qbTime">15</span></div>\n','',s)
 s=re.sub(r'/\* PHASE02 HUD PRESENTATION START \*/[\s\S]*?/\* PHASE02 HUD PRESENTATION END \*/\n\n?', '',s)
 s=s.replace('/* ---------- 메인 루프 ---------- */',code.replace('__TRANSPORT__',transport).rstrip()+'\n/* ---------- 메인 루프 ---------- */',1)
 adapter='  /* PHASE02 HUD ADAPTER */ renderArenaHud(); return; /* PHASE02 HUD ADAPTER END */\n'
 s=s.replace(adapter,'')
 s=s.replace('function updateQBar(){\n','function updateQBar(){\n'+adapter,1)
 s=s.replace('<div id="tbar" hidden>','<div id="tbar" tabindex="0" aria-label="교사 진행 제어. 작은 화면에서는 세로로 스크롤할 수 있습니다." hidden>')
 # Accessible names for retained controls; original handlers and visible labels stay intact.
 for id,label in [('menuBtn','게임 도구'),('camBtn','카메라 시점 전환'),('bgmBtn','배경음 켜기 또는 끄기'),('muteBtn','전체 소리 켜기 또는 끄기'),('goO','O 구역으로 이동'),('goX','X 구역으로 이동'),*[(f'go{i}',f'{i}번 구역으로 이동') for i in range(1,5)]]:
  s=re.sub(r'(<button[^>]*id="'+id+r'")(?![^>]*aria-label=)',lambda m:m[0]+' aria-label="'+label+'"',s)
 # Keep correct-answer emphasis but avoid the old1.13s brightness pulse on floor images.
 old_glow='  zoneGlow.material.opacity = az ? .18 + .14*Math.sin(t/180) : 0;\n'
 stable_glow='  /* STATIC ZONE HIGHLIGHT */ zoneGlow.material.opacity = az ? .18 : 0;\n'
 s=s.replace(stable_glow,old_glow)
 assert s.count(old_glow)==1,file
 s=s.replace(old_glow,stable_glow,1)
 # A real viewport change clears WebGL's default buffer; paint before the next game RAF.
 resize_block="""  /* CANVAS RESIZE FIX START */
  const canvasResized = cv.width !== Math.floor(w * renderer.getPixelRatio()) || cv.height !== Math.floor(h * renderer.getPixelRatio());
  if (canvasResized) renderer.setSize(w, h, false);
  /* CANVAS RESIZE FIX END */
"""
 paint_line='  /* CANVAS RESIZE PAINT */ if (canvasResized) renderer.render(scene, camera);\n'
 s=re.sub(r'  /\* CANVAS RESIZE FIX START \*/[\s\S]*?  /\* CANVAS RESIZE FIX END \*/\n','  renderer.setSize(w, h, false);\n',s)
 s=re.sub(r'  /\* CANVAS RESIZE PAINT \*/[^\n]+\n','',s)
 assert s.count('  renderer.setSize(w, h, false);\n')==1,file
 s=s.replace('  renderer.setSize(w, h, false);\n',resize_block,1)
 end="  $('emoteBar').style.left = S.role === 'teacher' ? '' : (w/2) + 'px';\n"
 assert s.count(end)==1,file
 s=s.replace(end,end+paint_line,1)
 flow=(a/'teacher-flow.js').read_text()
 s=s.replace('/* ---------- 메인 루프 ---------- */',flow+'/* ---------- 메인 루프 ---------- */',1)
 flow_tick="if (!S.gameWrite) flowTick();" if transport=="firebase" else "flowTick();"
 s=s.replace("  foldTick();\n  if (S.role === 'teacher')","  if (S.role === 'teacher')")
 s=s.replace(f'teacherTick(); {flow_tick} updatePanel();','teacherTick(); updatePanel();')
 s=s.replace('teacherTick(); flowTick(); updatePanel();','teacherTick(); updatePanel();')
 assert s.count("  if (S.role === 'teacher'){ teacherTick(); updatePanel(); }")==1,file
 s=s.replace("  if (S.role === 'teacher'){ teacherTick(); updatePanel(); }",
             f"  foldTick();\n  if (S.role === 'teacher'){{ teacherTick(); {flow_tick} updatePanel(); }}")
 s=s.replace('function sfx(k){\n  if (!AC || S.mute) return;\n  const','function sfx(k){\n  if (!AC || S.mute) return;\n  duckCue(k);\n  const')
 p.write_text(s)

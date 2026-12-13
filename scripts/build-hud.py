"""Generate read-only Phase02 HUD for both transports without editing engine logic."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1];a=root/'assets/hud'
css=(a/'hud.css').read_text();markup=(a/'hud.html').read_text();code=(a/'hud.js').read_text()
logos=''.join((root/'assets/entry'/f).read_text().replace('<svg ',f'<svg class="{cls}" ',1) for f,cls in [('logo.svg','entry-logo-base'),('logo-christmas.svg','entry-logo-season')])
markup=markup.replace('__LOGOS__',logos)
for file,transport in [('index.html','firebase'),('full-sync-70/index.html','websocket')]:
 p=root/file;s=p.read_text()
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
 p.write_text(s)

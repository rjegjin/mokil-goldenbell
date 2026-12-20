"""Embed reversible noninteractive seasonal scenery; leave game/world functions intact."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1];code=(root/'assets/arena/winter-arena.js').read_text().rstrip()
for file in ['index.html','full-sync-70/index.html']:
 p=root/file;s=p.read_text()
 s=re.sub(r'/\* PHASE03 ARENA START \*/[\s\S]*?/\* PHASE03 ARENA END \*/\n?', '',s)
 s=re.sub(r'/\* PHASE03 INIT \*/[^\n]+\n','',s)
 s=re.sub(r'  /\* PHASE03 FRAME \*/[^\n]+\n','',s)
 anchor='renderer.shadowMap.needsUpdate = true;\n\n'
 assert s.count(anchor)==1,file
 s=s.replace(anchor,anchor+code+'\n/* PHASE03 INIT */ const winterArena=createWinterArena(THREE,scene,renderer,boardTex,$(\'join\')); winterArena.sync(); /* PHASE03 INIT END */\n',1)
 s=s.replace('function frame(t){\n','function frame(t){\n  /* PHASE03 FRAME */ winterArena.sync(t); victoryShot(t); /* PHASE03 FRAME END */\n',1)
 s=re.sub(r'<!-- PHASE03 SNOW CONTROL START -->[\s\S]*?<!-- PHASE03 SNOW CONTROL END -->\n?', '',s)
 control='<!-- PHASE03 SNOW CONTROL START -->\n    <label id="arenaThemeControl" class="chip"><input id="arenaThemeToggle" type="checkbox">🎄 크리스마스</label>\n    <label id="arenaSnowControl" class="chip"><input id="arenaSnowToggle" type="checkbox">눈 내리기</label>\n<!-- PHASE03 SNOW CONTROL END -->'
 s=s.replace('<div id="hud" hidden>','<div id="hud" hidden>\n'+control,1)
 s=re.sub(r'<style id="phase03-arena-ui">[\s\S]*?</style>\n?', '',s)
 css='#game #arenaThemeControl{pointer-events:auto;min-height:44px;touch-action:manipulation}#game #arenaThemeToggle{width:18px;height:18px;vertical-align:middle;margin-right:8px;accent-color:var(--arena-gold)}#game #arenaSnowControl{pointer-events:auto;min-height:44px;touch-action:manipulation}#game #arenaSnowToggle{width:18px;height:18px;vertical-align:middle;margin-right:8px;accent-color:var(--arena-gold)}#game #arenaSnowToggle:focus-visible{outline:3px solid var(--arena-gold);outline-offset:3px}'
 s=s.replace('</head>','<style id="phase03-arena-ui">'+css+'</style>\n</head>',1)

 # Keep the spectator controls in the standalone HTML outputs.
 drone=(root/'assets/arena/drone.js').read_text()
 s=re.sub(r'/\* DRONE START \*/[\s\S]*?/\* DRONE END \*/\n','',s)
 s=s.replace('function camFollows(){','/* DRONE START */\n'+drone+'/* DRONE END */\nfunction camFollows(){',1)
 s=s.replace('  S.camMode = m;\n', '  S.camMode = m;\n  droneLabel(m==="drone");\n') if "droneLabel(m===" not in s else s
 s=s.replace('  if (camFollows()){','  if(S.camMode==="drone" && S.role==="teacher")droneStep(dt);\n  else if (camFollows()){',1)
 p.write_text(s)

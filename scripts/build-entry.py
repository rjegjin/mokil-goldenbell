"""Embed the same entry presentation in both stand-alone games; no server changes."""
from pathlib import Path
import base64,re
root=Path(__file__).resolve().parents[1];assets=root/'assets/entry'
css=(assets/'entry.css').read_text()
for key,file,mime in [('BARLOW','BarlowCondensed-Bold.woff2','font/woff2'),('RAJDHANI','Rajdhani-SemiBold.woff2','font/woff2'),('ARENA','arena.svg','image/svg+xml'),('WINTER','arena-christmas.svg','image/svg+xml')]:
 css=css.replace('__'+key+'__','data:'+mime+';base64,'+base64.b64encode((assets/file).read_bytes()).decode())
markup=(assets/'entry.html').read_text()
logos=''.join((assets/file).read_text().replace('<svg ',f'<svg class="{cls}" ',1) for file,cls in [('logo.svg','entry-logo-base'),('logo-christmas.svg','entry-logo-season')])
markup=markup.replace('__LOGOS__',logos)
icons={'STUDENT':'<circle cx="12" cy="7" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/>','TEACHER':'<path d="M8 4h13v12H10M15 8h3M15 11h3"/><circle cx="6" cy="10" r="3"/><path d="M1 22v-4a5 5 0 0 1 10 0v4"/>','ARROW':'<path d="M4 12h16m-6-6 6 6-6 6"/>'}
for key,paths in icons.items():markup=markup.replace('__'+key+'__',f'<svg class="entry-icon" viewBox="0 0 24 24" aria-hidden="true">{paths}</svg>')
js=(assets/'entry.js').read_text()
for file in ['index.html','full-sync-70/index.html']:
 p=root/file;s=p.read_text()
 s=re.sub(r'<style id="phase01-entry">[\s\S]*?</style>\n?', '',s)
 s=s.replace('</head>','<style id="phase01-entry">\n'+css+'</style>\n</head>',1)
 a=s.index('<div id="join"');b=s.index('<!-- ================= 게임 ================= -->',a)
 host_labels=('교사·관리자','교사·관리자 비밀번호','교사·관리자로 입장') if file=='index.html' else ('교사','교사 비밀번호','교사로 입장')
 entry=markup
 for key,label in zip(('TAB','PASSWORD_LABEL','ENTER'),host_labels): entry=entry.replace('__HOST_'+key+'__',label)
 s=s[:a]+entry+'\n'+s[b:]
 s=re.sub(r'<script id="phase01-entry-ui">[\s\S]*?</script>\n?', '',s)
 s=s.replace('</body>','<script id="phase01-entry-ui">\n'+js+'</script>\n</body>',1)
 s=s.replace('width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no','width=device-width, initial-scale=1')
 p.write_text(s)

# Phase02 reuses this entry point so regenerating entry also refreshes the HUD.
import runpy
if (root/"scripts/build-hud.py").exists(): runpy.run_path(str(root/"scripts/build-hud.py"))

# Phase03 seasonal geometry shares the same deterministic generation entrypoint.
if (root/"scripts/build-arena.py").exists(): runpy.run_path(str(root/"scripts/build-arena.py"))

# Keep the existing Firebase player data in sync with the credited local recordings.
if (root/"scripts/build-music.py").exists(): runpy.run_path(str(root/"scripts/build-music.py"))

"""Generate the existing Firebase playlist data; do not change the audio player or WS synth."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'assets/music/manifest.json').read_text())
tracks=[{k:t[k] for k in ['title','use','src','source']} for t in manifest['tracks']]
p=root/'index.html';s=p.read_text();pattern=r'const MUSIC_TRACKS = \[[\s\S]*?\n\];'
assert len(re.findall(pattern,s))==1
s=re.sub(pattern,lambda _: 'const MUSIC_TRACKS = '+json.dumps(tracks,ensure_ascii=False,indent=2)+';',s,count=1)
s=s.replace("🎶 음악 목록", "🎄 캐롤 목록")
p.write_text(s)

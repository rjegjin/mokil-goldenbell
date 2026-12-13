# 골든벨 캐롤 재생 목록 변경

현재 GitHub Pages에서 사용하는 Firebase 버전의 기존10곡을 캐롤 연주10곡으로 교체했다. WebSocket 버전은 기존 합성 음향만 있어 이번 목록 변경 대상으로 확대하지 않았다. 서버·인증·방·게임·렌더러 로직은 그대로다. 운영 반영·병합·공개 push 없음.

## 목록과 권리 확인

즐거운 크리스마스, 징글벨, 아름답게 장식하세, 오 크리스마스 트리, 천사들의 노래가, 오 베들레헴 작은 골, 그 맑고 환한 밤중에, 이 아기는 누구일까, 오 거룩한 밤, 고요한 밤.

공식 카탈로그에서 녹음별 파일명·ISRC·길이·악기를 확인하고 Kevin MacLeod의 공식 다운로드를 사용했다. [공식 FAQ](https://incompetech.com/music/royalty-free/faq.html)와 [라이선스 안내](https://incompetech.com/music/royalty-free/licenses/)의 CC BY4.0 출처 표시 조건을 확인했다. 전통 선율과 별개로 녹음의 이용 조건을 따른다. 곡별 출처·라이선스·재인코딩 사실을 게임 메뉴와 assets/music/CREDITS.md에 기록했다.

## 변경과 보존

- assets/music/carol-01..10.mp3:64kbps/stereo/44.1kHz로 재인코딩, 곡을 자르거나 편곡하지 않음. 현재 목록 합계 13,008,151bytes(약13MB). 새 이름으로 이전 MP3 캐시 혼용 방지.
- assets/music/manifest.json:곡명·추천 상황·공식 원제·URL·ISRC·길이·배포/원본 SHA256. 기존 파일과 출처는 캐시 호환성을 위해 남기고 legacy-manifest.json/CREDITS-LEGACY.md로 보존.
- scripts/build-music.py 및 기존 생성 진입점:manifest에서 Firebase의 MUSIC_TRACKS JSON만 생성. 화면 메뉴 이름은 캐롤 목록으로 변경.
- index.html:위 데이터·이름 갱신. 순서 반복·이전/다음·일시정지·음량20%·학생 기본OFF·지연 로딩·저장 키·오류 처리 코드는 변경하지 않았다. full-sync-70/index.html은 이번 변경에서 바뀌지 않았다.
- 보존 검사는 허용하는 예외에 명시적 MUSIC_TRACKS JSON 데이터만 추가했다. JSON이 아닌 실행 식은 제외하지 않으며, 재생/판정/이동/통신을 포함한 나머지 전체 모듈 비교를 유지한다.

## 검증

- 기존 목록에 캐롤이 없어 의미 있는 red 확인 후, 캐롤·로컬 파일 해시·manifest와 실행 배열 일치 및 기존 재생기 검사6/6 PASS.
- 전체 Node36/36, 서버4/4 PASS. 생성기 멱등성 및 재생 목록 JSON을 제외한 모든 script 보존 확인.
- 실제 Chromium Audio로10파일을 디코딩하고 재생 시간이 증가하는 것 확인. 마지막 곡을 실제 끝 직전으로 탐색해 native ended 이벤트에 따라1번으로 돌아감 확인. 실제27분 전체 청취 시험을 했다는 의미는 아니다.
- 재생 전 MP3 요청0·이전/다음·일시정지·390px 모바일 선택·선택/음량 저장 검사 통과. 기기 스피커 청취/물리 휴대폰/운영 Firebase는 미검증.
- evidence/music-carols/에 공식 선택 메타데이터·ffprobe 정보·실패/성공 로그·브라우저 재생·모바일 화면 보존.
- 기존 모바일 회색 안내문 수정은 여전히 로컬 상태이며 깜빡임 원인은 미확정이다. 이번 음악 교체로 이를 해결했다고 주장하지 않는다.

```bash
python scripts/build-entry.py
node --test tests/*.test.cjs
NODE_PATH=/tmp/mokil-dec12-check/node_modules node tests/mokil-carols-browser.cjs
```

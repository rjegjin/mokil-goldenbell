# Phase 01 visual assets

- `logo.svg`, `logo-christmas.svg`, `arena.svg`, `arena-christmas.svg`: created for this implementation. Abstract bell/shield design, not an official school emblem. Static snow; no animations or third-party illustrations.
- Barlow Condensed Bold: Copyright 2017 The Barlow Project Authors. SIL Open Font License 1.1, see `barlowcondensed-OFL.txt`. Source: https://github.com/google/fonts/tree/main/ofl/barlowcondensed
- Rajdhani SemiBold: Copyright (c) 2014, Indian Type Foundry. SIL Open Font License 1.1, see `rajdhani-OFL.txt`. Source: https://github.com/google/fonts/tree/main/ofl/rajdhani
- Original font files converted from TTF to WOFF2 with fontTools, retaining font metadata. Embedded into generated HTML to avoid changing the WebSocket server's static routing. No new CDN dependency. `font-display:swap`, system fallback.
- Existing Pretendard loading and fallback remain unchanged. See https://github.com/orioncactus/pretendard for the existing font's OFL. No new Korean font download added.
- These credits do not grant a license to the pre-existing game. Original OXplayground attribution and the repository's unresolved redistribution notice remain in place.

# PR #72: rescue visibility correction

Director rejected the external rescue placement at `27208ef46dfa899d976b7c90c75f2b19b77356bc`.

The rescue was a separate grid row after `.game`. At page scroll offset zero its bottom was 790px on a 1280×720 viewport, and 521px on 844×390. Previous tests checked visibility only after `scrollIntoView`, so they did not protect visibility at the page top. Baseline Chrome capture: 24/40 cases below the viewport (S005/S008, four states, five viewport sizes).

Move the existing `question-return` element inside `.game`, with absolute top/right placement and a 44 CSS-pixel minimum touch target. It remains independent of dialogue/actions; the Goal, feedback, Support and speech controls keep their existing layout. Explicit `[hidden]` styling preserves non-question visibility. CSS SRI in HTML is regenerated. No controller, screen-model, runner, Speech, Save, Story or Graphic changes.

`rescue-visibility-browser.py` checks S005/S008 at 1280×720, 390×844, 375×667, 844×390 and 390×280, in waiting/listening/explicit REJECT/Support3 states. It checks page-top viewport bounds and hit testing, non-overlap with all dialogue controls, absence of the obsolete stop button, and actual rescue click. It saves page-top and normal-play screenshots. ASR is mocked; Chrome rendering and clicks are real. iPhone dimensions are emulated in Chrome, not physical Safari certification.

The existing all-question browser gate now requires rescue containment inside the stage instead of the obsolete external-row contract. The new regression runs in the existing S008 CI job. Production remains unmerged; independent QA and Director HOLD remain.

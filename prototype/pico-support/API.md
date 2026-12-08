# Pico Support API 1 / package 1.0.0

Pico Support is an independent zero-dependency CommonJS/browser module. Run `npm test` here, or open `demo.html` via HTTP. The demo requests only this directory; it does not load common V2. `index.js` exports the identical API through `module.exports` or `globalThis.PicoSupport`. `pico.css` is the sole Pico layout stylesheet. Package version is `1.0.0`, contract major `apiVersion: 1`.

## Input

`createPicoSupport({onEvent?})` returns `{update(input), act(type, revision?), screen(), reset()}`.

`update` takes a JSON value, validates it, copies it, and returns an immutable screen. A host-supplied opaque `key` identifies one line or question within a session. Change the key on a new question, line, reload or Story switch. Pico knows no Story identifiers or cursor format.

```js
const input = {
  apiVersion: 1,
  key: 'session-token/question-token',
  mode: 'question',
  goalJa: '承認済み日本語Goal',
  hints: ['承認済みhint1', '承認済みhint2', '承認済みhint3'],
  speech: {
    state: 'ready', // ready | listening; host owns recognition lifecycle
    recognizedText: null, // optional host observation
    decision: null,       // optional host result: Pico NEVER evaluates it
    feedbackJa: null,    // optional host-authored feedback
    attemptId: 0         // optional host result identity
  },
  notice: '' // optional transient host failure message
};
```

Story input is `{apiVersion:1,key,mode:'story',english,japanese?}`. The English string includes any speaker prefix prepared by the host. `inactive` input requires only apiVersion/key/mode; it clears active Pico presentation. A mode/key change resets hints to 0, Story support closed, language English. Same key preserves local presentation state. A new speech observation resets feedback dismissal; opening a hint dismisses old feedback locally. Goal never disappears.

## Screen and events

Screen fields: `apiVersion,version,key,revision,kind,text,secondary,buttons,rescue,threeRow,supportStage,displayMode,dialogueHeight`. A button is `{id,label,disabled,title}`. Height is reference pixels in a 1560×720 stage; stage/container scales uniformly. Screen and descendants are frozen. No input object is modified.

`act(type, revision = screen().revision)` accepts only a currently enabled control. It updates **local presentation only**, returns an immutable `{apiVersion:1,type,key,revision}` and calls `onEvent` synchronously. Invalid/stale/disabled controls return null and emit nothing. The revision in an event is the originating screen revision. Consumers must validate current session/key before running asynchronous work. Old DOM callbacks are additionally retired by `createView`.

| Event | Local effect | Host responsibility |
|---|---|---|
| NEXT | none | advance Story and checkpoint |
| OPEN_SUPPORT | Story 2→4 controls, or hints 0→1→2→3→3 | cancel/invalidate current recognition if in question; publish current input |
| SHOW_ENGLISH / SHOW_JAPANESE | change displayed Story language | no Story/Save mutation |
| REPLAY | always disabled in frozen audio policy | no replay introduced |
| REQUEST_SPEECH | none | execute SpeechRecognition and Judge; send state/feedback; on ACCEPT advance directly |
| SKIP_QUESTION | none | invalidate recognition, durable skip/save, advance next authored step; never record ACCEPT |

Pico never advances on ACCEPT or SKIP itself. It does not import a runner, Judge, storage, browser speech, assets or Story data. Host success replaces the question input with the next screen; no extra success screen exists.

## DOM adapter and placement

`createView({document,root,rescueRoot})` renders the returned screen using `render(screen,onAction)`, with `onAction(type,screenRevision)`; `hide()` retires callbacks/hides rescue and `dispose()` removes it. `root` is the dialogue mount, `rescueRoot` is the reference stage. Both may be supplied by a minimal standalone HTML host. Load `pico.css`.

The view alone creates Pico text, hints, buttons, names, disabled state and independent rescue. The host must not also render a legacy Pico UI. `createView` wraps the supplied reference stage in one private Pico operation layout; it does not change the authored Graphic, backdrop rendering or game logic. Normal Story adds no bands or stage size cap. `dispose` restores the original stage node.

### Communication rescue placement contract

The **entire Graphic/reference stage is a protected rectangle**, including Goal, hints and speech controls. Rescue never paints over that rectangle. During a question, Pico reserves a full-width band above and below it, each `measured rescue height + 2 × 8px`. The button retains its physical >=44px touch target. The whole 1560×720 stage is uniformly fitted to a maximum height of `visual viewport height − 2 bands − 4px rounding clearance`; no individual Graphic is resized or cropped. On narrow portrait screens, available width remains the limiting size.

The view measures the stage and actual visual viewport on render, scroll, resize and observed size changes. It prefers the **below-stage band**, next to the Goal/speech area. If that full button would leave the viewport, it chooses the above-stage band. The two-band height budget guarantees at least one complete band can be visible while the stage/operation area is in view. A page scrolled entirely away from the game is outside this visibility condition. Horizontal placement uses the intersection of stage width and visual viewport with 8px clearance.

Position is absolute **within Pico's reserved operation layout**, never `position:fixed`. Scroll does not alter input, hint state, focus, Story or Save, and the view never scrolls the page to make its own button visible. The existing host may reveal its play surface on render; subsequent ordinary wheel scrolling must also preserve rescue visibility without that reveal. `data-pico-placement` exposes the chosen band for DOM diagnostics.

Bottom dialogue remains 108 reference pixels, 140 only for visible feedback/notice requiring the third row; hints alone stay108 and controls stay left aligned. `data-pico-version`, `data-support-stage`, `data-display-mode` describe rendered state. Rescue remains hidden outside questions. Standard mounts keep existing accessible `text/support/actions/question-return` IDs; mount one view per document.

## Versioning

This private package is versioned in Git independently of the common V2 adapter. Compatible fixes increment patch; additive compatible API increments minor; breaking fields/events/placement contracts increment major and `API_VERSION`. Common V2 explicitly checks API major and the pinned package version. `VERSION`, package.json and VERSION.json must agree. There is no silent fallback to old UI. Every release requires independent contract tests and standalone Chrome tests first, then host integration and S005–S008 regression. Demo and integrated fixed-SHA URLs identify an exact release. No public npm publication or Production integration is performed.

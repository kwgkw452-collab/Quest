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

The view alone creates Pico text, hints, buttons, names, disabled state and independent rescue. The host must not also render a legacy Pico UI. Rescue is inside the stage at top/right with a >=44 CSS-pixel target. Bottom dialogue is 108 reference pixels, 140 only for visible feedback/notice requiring the third row; opening hints alone stays 108, controls left aligned. The host supplies stage containment and viewport fitting; it owns Graphics. `data-pico-version`, `data-support-stage`, `data-display-mode` describe rendered state and support browser contract checks. `hidden` rescue remains absent outside questions. Standard mounts keep existing accessible `text/support/actions/question-return` IDs; mount one view per document.

## Versioning

This private package is versioned in Git independently of the common V2 adapter. Compatible fixes increment patch; additive compatible API increments minor; breaking fields/events/placement contracts increment major and `API_VERSION`. Common V2 explicitly checks API major and the pinned package version. `VERSION`, package.json and VERSION.json must agree. There is no silent fallback to old UI. Every release requires independent contract tests and standalone Chrome tests first, then host integration and S005–S008 regression. Demo and integrated fixed-SHA URLs identify an exact release. No public npm publication or Production integration is performed.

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

The view owns Pico text, hints, buttons, disabled state and the operation console. The host must not render a second Pico UI. Public API 1 and version1.0.0 remain unchanged.

### Communication rescue placement contract

A question uses **one console**, always ordered Goal/feedback/hints and speech controls (108 or140 reference pixels), followed by the rescue operation row. The rescue is a normal-flow button (`position:static`), with a >=44 CSS-pixel target and 8px row padding. It never switches between above/below positions, and its gap from the dialogue stays8px during scrolling.

The Graphic stage and console are separate protected rectangles. The stage retains its 1560×720 reference aspect; no image data or individual Graphic is resized or cropped. The complete question layout is placed first in the document flow. The stage and dialogue scale uniformly to fit the viewport together with the physical rescue row. For inner width W and dialogue reference height D, W is capped by `(viewport height − rescue row height −26px flow/border space −4px rounding clearance) ×1560/(720+D)` and available page width. This calculation runs on render/resize/observed size change, not on scroll.

The console follows the stage with an8px gap and uses CSS `position:sticky; top:8px`. It can reach that sticky threshold only after the preceding Graphic has left the viewport; it therefore does not cover the Graphic. Goal, feedback, speech and rescue stay in the same console while scrolling. Pico has no scroll listener, coordinate-based placement chooser or fixed-position rescue. The host may initially reveal the stage on question render/resize; tests must also check subsequent ordinary scrolling without position adjustment.

The view temporarily portals the existing stage and dialogue to that question layout, preserving the original nodes and origin anchors. Outside questions, it restores the stage's original placement/inline width/margins and the dialogue's original stage mount; the console/rescue are hidden. Normal Story keeps its2/4 buttons and108 reference pixels. `dispose()` restores both original nodes and removes observers/listeners.

The existing IDs `text/support/actions/question-return` remain. `data-pico-version`, `data-support-stage`, `data-display-mode` describe rendered state; `data-pico-placement=console` is constant. Mount one view per document. Story/Judge/Speech/Save and SKIP_QUESTION semantics are outside this layout contract.

## Versioning

This private package is versioned in Git independently of the common V2 adapter. Compatible fixes increment patch; additive compatible API increments minor; breaking fields/events/placement contracts increment major and `API_VERSION`. Common V2 explicitly checks API major and the pinned package version. `VERSION`, package.json and VERSION.json must agree. There is no silent fallback to old UI. Every release requires independent contract tests and standalone Chrome tests first, then host integration and S005–S008 regression. Demo and integrated fixed-SHA URLs identify an exact release. No public npm publication or Production integration is performed.

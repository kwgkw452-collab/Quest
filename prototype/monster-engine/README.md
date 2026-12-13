# Monster Battle Engine — completion V1

This continues PR #81 from ff580124bb5998b2cce257eb907dbc4d4b7dd05d. It is a reusable engine, NOT Mistfang Story and NOT an S008 connection. Independent QA / Director HOLD. No Production merge.

## Responsibilities / public connection

- `index.js`: `createBattle({words,goal=3})` owns normalized whole-word vocabulary, distinct accepted words, count, phase, completed/skipped and `graphicStage` 0..3. Default goal 3 maps 0/1/2/3 correct words directly to stages 0/1/2/3. Other target counts proportionally map into the four stages. No graphics or Story embedded. Terminal states ignore late results. `state()` returns a frozen observation, not a mutable cursor. `isVocabulary(word)` validates hint data without changing state.
- `pico-bridge.js`: `createBridge({battle,goalJa,hints,session})` translates observations to the existing Pico API 1 `mode:question`. No new Pico mode or copied renderer. `sync()` returns the shared screen, `act(type,revision)` delegates leases and hint stages to Pico. A new accepted word changes the question key and resets hints. New Battle = new bridge/session. All English examples in hint 3 must belong to that Battle's vocabulary; hints 1/2 are Japanese.
- `speech-session.js`: `createSpeechSession({battle,recognize,cancelSpeech,onChange,timeoutMs=15000})` exposes `speak/cancel/skip/dispose`. One pending recognition, epoch invalidation, deadline and error handling. Skip invalidates pending recognition before ending; it never adds an answer. A cancelled/unresolved recognizer cannot revive a finished Battle. It has no DOM, Story advancement or storage.
- Host: receives change callbacks, selects its own Graphic by `graphicStage`, and advances its own Story after completed/skipped. Battle engine does not advance Scenes. The demonstration uses the immutable PR61 bundle (c8ec26...) directly for `createRunner` and `createBrowserSpeech`; it never modifies/rebuilds that bundle. Host fixture is S999, not registered as a real Story.
- The ONLY UI owner is existing `prototype/pico-support/index.js` (`createPicoSupport` / `createView`) and its original CSS. No changes to either. Story keeps its approved 2→4 controls; Battle uses two controls + separate rescue. Replay remains disabled under audio freeze.

## Browser demonstration

Open `browser-demo.html` over HTTPS or localhost. It uses native Chrome SpeechRecognition unless the **test** installs a mocked SpeechRecognition. No fixed answer script, hidden word injection, auto-accept, persistent Save or S008 link. The read-only `MonsterDemo.snapshot()/events()` is for evidence. Stage cards are generic visual fixtures, not Monster artwork.

Vocabulary fixture includes `rain`, the English example in the approved `weather-hints.js`. The hint data itself is unchanged. Other themes supply their own vocabulary/three hints/artwork through the same API.

The host CSS keeps the same shared Pico DOM. At narrow widths it uses readable text/controls within 108/140px; it never creates a second Pico view or changes common Pico CSS. At desktop it uses the original reference-coordinate scaling. No scroll-based relocation or fixed-position rescue.

## No Save

All Battle state is memory only. Reload returns to the first fixture Story and a subsequent Battle starts at count/stage 0. No localStorage, sessionStorage, Web Locks or tab synchronization. Existing Story Save is not accessed.

## Reproduction

```sh
node --test prototype/monster-engine/monster-engine.test.cjs prototype/pico-support/three-engine-contract.test.cjs
python -m pip install playwright==1.56.0
# Chrome may be supplied by CHROME_EXECUTABLE; otherwise install Chromium.
python -m playwright install --with-deps chromium
python prototype/monster-engine/browser.test.py
```

`MONSTER_URL` selects a fixed HTTPS URL; `MONSTER_PICO_EVIDENCE` selects the evidence directory. Browser tests inject ONLY mocked SpeechRecognition results; real domain, Pico, Story Runner and rendering execute normally. They check the bytes of the certified PR61 bundle and the shared Pico/module assets actually delivered to Chrome. No real microphone or physical Safari PASS is claimed.

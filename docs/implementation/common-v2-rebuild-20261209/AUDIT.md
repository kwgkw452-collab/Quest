# Pre-implementation audit

- PR61 and chosen PR70 latest HEADs match the supplied SHAs. PR70 adds current S008 and revised safe-area images; its latest skip change modifies runner/bundle/UI. PR71 copies earlier S008 graphics and is not substituted for the specified newer branch.
- `unified.js` mixes bootstrap, Save migration, Graphic restoration, Story advancement, microphone requests, rendering and document presentation. Both domain `v.actions` and local render branches decide controls. LISTENING exposes `stop` and maps it to the abolished label.
- Return dispatch branches on `storyId === 'S008'`. S008 skips, while S005–S007 go to RETURNED/selection and may resume the same unsolved challenge. This is a direct shared-engine inconsistency.
- UI checkpoints catch and log storage failure but proceed. A displayed skip can therefore leave an older saved cursor and repeat after reload. Runner skip itself does not durably save.
- Detached DOM controls have no render lease. Old ordinary/Communication handlers can still be invoked after replacement. Session/request guards exist for asynchronous Story/Speech results and should be retained in one controller, not duplicated in view functions.
- Communication's support/Judge/late-attempt logic already has useful isolation and approved regression coverage. Judge, Save serialization, legacy cursor mapping and Vocabulary Battle are separately implemented and are reuse candidates.
- Speech driver normally waits for onend even after onerror/onresult. The player needs an explicit terminal-event option while preserving the default compatibility behavior and the Audio/Voice freeze.
- Graphic is background-size:cover in the baseline; the common 1560x720 inner frame and one viewport-owned rescue surface should be explicit, avoiding independent artwork cropping/scaling. S008 corrected image bytes remain frozen.
- Baseline tests, compatibility metadata and historical docs include old stop/three-action expectations. Keep those results identifiable. New screen-policy/DOM tests must cover the latest approved states and reject obsolete controls, instead of weakening assertions to accept either version.

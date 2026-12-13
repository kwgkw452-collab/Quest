/* Isolated integration pilot. Never loaded by Production. 
 * Uses the existing st004 -> m004 -> S005 sequence without changing it.
 * Fail closed at the first unapproved transition instead of skipping Battles.
 */
(function () {
  "use strict";
  function assertLink(from, to) {
    const story = StoryRegistry.get(from);
    if (!story || story.nextStoryId !== to) {
      throw new Error("LOCKED_ROUTE_MISMATCH: " + from + " → " + to);
    }
  }
  async function start() {
    GameCore.cache();
    SaveManager.init();
    // Audio playback remains frozen through S015. Suppress legacy playback
    // in this isolated preview; SpeechRecognition itself is not replaced.
    if (window.AudioManager) {
      ["playBgm", "playSe", "playVoice"].forEach(function (key) {
        if (typeof AudioManager[key] === "function") AudioManager[key] = function () {};
      });
    }
    if (window.DialogueVoiceAudioInternal) {
      DialogueVoiceAudioInternal.play = function () {};
    }
    assertLink("st004", "m004");
    assertLink("m004", "S005");
    // S005's approved successor battle and the subsequent Camp/Morning routes
    // are not yet established: do not silently jump to S006.
    const s005 = StoryRegistry.get("S005");
    if (!s005 || s005.nextStoryId) throw new Error("UNAPPROVED_S005_SUCCESSOR");
    const state = {playerName: SaveManager.getData().player.name || ""};
    if (window.AudioManager && typeof AudioManager.stopAll === "function") {
      AudioManager.stopAll();
    }
    await SceneManager.start("st004", state);
    GameCore.showDialogue("ピコ",
      "ここまでの接続試験は終了しました。S006へ進む前の正式Monster BattleとCAMP／Morning接続は検証待ちです。\nS006へ勝手に移動しません。");
  }
  window.addEventListener("DOMContentLoaded", function () {
    start().catch(function (e) {
      console.error("S004-S008 integration HOLD:", e);
      if (window.GameCore) {
        GameCore.cache();
        GameCore.showDialogue("接続検証 HOLD", String(e.message || e));
      }
    });
  });
})();

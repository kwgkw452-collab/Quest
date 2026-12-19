/* Isolated draft only: retain Chimera c4b6808 as a scoped compatibility runtime.
 * Do not load this in Production or replace the shared legacy engine. */
(function () {
  "use strict";
  const BRIDGE = "S005_TO_S006";
  const SE = "m005HitPurify";
  const SE_FILE = "verification/s004-s008-integration/chimera-assets/se_m005_hit_purify_v1.wav";
  let installed = false, runtimeInstalled = false;
  function installBattleRuntime() {
    if (runtimeInstalled) return;
    const chimera = window.MonsterDatabase.get("m005");
    const audio = window.AudioDatabase;
    const base = window.MonsterBattleManager;
    const original = window.QuestChimeraBattleManager;
    if (chimera?.questionId !== "word.m005-animals" ||
        typeof base?.start !== "function" || typeof original?.start !== "function" ||
        !audio?.se || !audio?.assets || (audio.se[SE] && audio.se[SE] !== SE_FILE) ||
        (audio.assets[SE] && audio.assets[SE].file !== SE_FILE)) {
      throw Error("005→006の正式な接続先・素材を確認できなかったため、起動を中止しました。");
    }
    // Register only the missing asset key; the rest of the audio catalog stays untouched.
    audio.se[SE] = SE_FILE;
    audio.assets[SE] = { file: SE_FILE, category: "SE", loop: false, version: "1",
      licenseRef: "licenses/M005_SE_ASSIGNMENT_V1_MANIFEST.md" };

    // The original Chimera battle uses its opt-in verdicts, sprites and Pico UI.
    // All other battles (including the m004 extension) keep their current runtime.
    const getMonster = window.MonsterDatabase.get;
    window.MonsterDatabase.get = function (id) {
      const def = getMonster.call(this, id);
      if (def?.monsterId !== "m005") return def;
      const battle = def.battle;
      def.battle = { ...battle,
        hitGraphics: battle.hitGraphics.slice(),
        answerClassification: { ...battle.answerClassification,
          feedback: { ...battle.answerClassification.feedback } },
        picoSupport: { ...battle.picoSupport }
      };
      return def;
    };
    let selected = base;
    window.MonsterBattleManager = {
      ...base,
      start(monsterId, ...args) {
        selected = monsterId === "m005" ? original : base;
        return selected.start(monsterId, ...args);
      },
      cancel(...args) { return selected.cancel(...args); },
      getContext(...args) { return selected.getContext(...args); }
    };
    runtimeInstalled = true;
  }

  // Keep the separate historical legacy pilot working; the formal route uses
  // only installBattleRuntime and never registers this legacy S006 bridge.
  function install() {
    if (installed) return;
    const reg = window.StoryRegistry;
    const ben = reg.get("S005");
    const s006 = reg.get("S006");
    if (!ben || ben.nextStoryId || !s006 || s006.nextStoryId || reg.has(BRIDGE) || reg.has("m005") ||
        !window.CampDatabase.get("CAMP_AFTER_ST004") || !window.MorningDatabase.get("MORNING_M004")) {
      throw Error("旧試験版の005→006の接続先が変わっています。");
    }
    installBattleRuntime();
    const C = window.StoryCommands;
    reg.register({
      id: BRIDGE, title: "005から006への接続", nextStoryId: "S006",
      steps: [
        C.camp("CAMP_AFTER_ST004", "beforeS006Camp"),
        C.morning("MORNING_M004", "beforeS006Morning"),
        C.monsterBattle("m005", "chimeraBattle")
      ]
    });
    ben.nextStoryId = BRIDGE;
    installed = true;
  }
  window.QuestIntegration006 = Object.freeze({ install, installBattleRuntime });
})();

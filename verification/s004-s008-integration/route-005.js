/* Candidate-only 004→005 routing. Never load this from index.html or dev.html. */
(function () {
  "use strict";
  const NIGHT = "S004_TO_S005_NIGHT";
  const CAMP = "CAMP_AFTER_ST004";
  let installed = false;

  function install() {
    if (installed) return;
    const registry = window.StoryRegistry;
    const st004 = registry.get("st004");
    const battle = registry.get("m004");
    const ben = registry.get("S005");
    const campTemplate = window.CampDatabase.get("CAMP_M004");
    const morning = window.MorningDatabase.get("MORNING_M004");
    const oldTail = battle?.steps?.at(-1);
    if (st004?.nextStoryId !== "m004" || battle?.nextStoryId !== "S005" ||
        !ben || ben.nextStoryId || !campTemplate || !morning ||
        oldTail?.type !== "branch" || oldTail.thenSteps?.length !== 2 ||
        oldTail.thenSteps[0].type !== "camp" || oldTail.thenSteps[0].campId !== "CAMP_M004" ||
        oldTail.thenSteps[1].type !== "morning" || oldTail.thenSteps[1].morningId !== "MORNING_M004" ||
        oldTail.elseSteps?.length || registry.has(NIGHT) || window.CampDatabase.has(CAMP)) {
      throw Error("004→005の原本と接続予定が一致しないため、起動を中止しました。");
    }
    const campDialogue = campTemplate.steps.filter(step => step.type === "dialogue");
    if (campDialogue.length !== 1 || campDialogue[0].button !== "休む") {
      throw Error("既存キャンプ演出が変更されているため、起動を中止しました。");
    }

    // Reuse the original camp presentation, but do not mention a battle that has not happened.
    window.CampDatabase.register({
      id: CAMP,
      steps: campTemplate.steps.map(step => step === campDialogue[0]
        ? { ...step, text: "静かな夜が訪れた。" }
        : step)
    });
    registry.register({
      id: NIGHT,
      title: "004から005へのキャンプと朝",
      nextStoryId: "m004",
      steps: [
        window.StoryCommands.camp(CAMP, "beforeS005Camp"),
        window.StoryCommands.morning("MORNING_M004", "beforeS005Morning")
      ]
    });
    // The registry entries are freshly loaded within the isolated page only.
    // Keep the original voiced st004 steps, the original Battle, and Ben's story.
    // Move the camp/morning out of the old post-Battle slot; do not play them twice.
    battle.steps = battle.steps.slice(0, -1);
    st004.nextStoryId = NIGHT;
    installed = true;
  }
  window.QuestIntegration005 = Object.freeze({ install });
})();

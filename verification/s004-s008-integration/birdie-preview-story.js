// Original Birdie encounter; only its draft-local route/monster keys are different.
(function () {
  "use strict";
  var C = StoryCommands;
  var story = {
    id: "FORMAL_BIRDIE_007",
    title: "Birdie — 鳥の名前",
    nextStoryId: null,
    steps: [
      C.clear(),
      C.background("forestClearing"),
      C.monster("m997", "normal"),
      C.dialogue("", "森の道で、色あざやかな鳥のモンスターに出会った。"),
      C.dialogue("Birdie", "I want to make bird friends!"),
      C.dialogue("ピコ", "鳥の名前を覚えたいみたいピコ！英語で3種類教えてあげよう！", { button: "バトル開始" }),
      C.monsterBattle("m997", "birdieBattle", { preserveBgm: true })
    ]
  };
  StoryRegistry.register(story);
})();

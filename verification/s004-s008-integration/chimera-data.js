(function () {
  "use strict";

  MonsterDatabase.register({
    monsterId: "m005",
    questionId: "word.m005-animals",
    name: "百獣のキメラ",
    // User-supplied stage assets; the approved Character Source remains unchanged.
    // SHA-256 and Graphic LOCK conditions: docs/M005_GRAPHIC_LOCK.md.
    image: {
      normal: "verification/s004-s008-integration/chimera-assets/m005_chimera_stage_0.png",
      calm: "verification/s004-s008-integration/chimera-assets/m005_chimera_stage_1.png",
      peaceful: "verification/s004-s008-integration/chimera-assets/m005_chimera_stage_2.png",
      defeated: "verification/s004-s008-integration/chimera-assets/m005_chimera_stage_3.png"
    },
    effect: { intro: "shake", success: "flash", retreat: "fadeOut" },
    audio: { warning: "monsterWarningReveal" },
    presentation: { background: "forestClearing" },
    encyclopedia: { entryId: "m005", englishName: "Beast Chimera", targetCategory: "動物（ほ乳類・は虫類）" },
    hintNpcId: "pico",
    battle: {
      guide: "マスター！動物たちの魂が迷っているピコ！知っている『動物』の英語を叫んで落ち着かせて！",
      requiredUniqueAnswers: 3,
      hitSe: "m005HitPurify",
      hitSeVolume: 0.80,
      playPurifySe: false,
      completionSe: "battlePurify",
      completionSeVolume: 0.70,
      dictionaryId: "animals.mammals-reptiles.v1",
      hitGraphics: ["normal", "calm", "peaceful", "defeated"],
      answerClassification: {
        categoryOutDictionaryId: "animals.category-out.v1",
        feedback: {
          CATEGORY_OUT: "ほ乳類か、は虫類のなかまを言ってね！",
          UNKNOWN: "ごめんね、ピコの辞書にはないみたい。"
        }
      },
      picoSupport: {
        showOnIntro: false,
        label: "ピコのサポート",
        text: "動物の名前を思い出すピコ！\n犬や猫、ライオンみたいな動物ピコ！\nたとえば “dog”, “cat”, “lion” ピコ！"
      },
      duplicateMessage: "その動物はもう伝えたピコ！別の動物の英語を言ってみよう！",
      completionMessage: "動物たちの魂が落ち着いて、百獣のキメラは浄化された！"
    }
  });
})();

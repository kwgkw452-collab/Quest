(function () {
  "use strict";

  function getMonster(monsterId) {
    var monster = MonsterDatabase.get(monsterId);
    if (!monster) throw new Error("Monster not found: " + monsterId);
    return monster;
  }

  function getHint(monster, hintLevel) {
    var level = Math.max(0, Math.min(3, Number(hintLevel) || 0));
    if (level === 0) return null;
    var campMessages = monster && monster.battle && monster.battle.pseudoCampMessages;
    if (Array.isArray(campMessages) && campMessages[level - 1]) return campMessages[level - 1];
    var question = QuestionDatabase.get(monster.questionId);
    if (!question) throw new Error("Question not found: " + monster.questionId);
    if (level === 1) return question.hint ? "最初の音は『" + String(question.hint).charAt(0) + "』だよ。" : "問題の言葉を、最初の音から思い出してみよう。";
    if (level === 2) return question.hint ? "『" + question.hint + "』に近い音だよ。" : "ゆっくり区切って言ってみよう。";
    return question.answers[0] ? "答えは『" + question.answers[0] + "』だよ。一緒に言ってみよう。" : "表示された言葉を、そのまま言ってみよう。";
  }

  function canonicalAnswer(monster, answer) {
    var dictionaryId = monster && monster.battle && monster.battle.dictionaryId;
    if (!dictionaryId) return String(answer || "").toLowerCase();
    return WordDictionaryDatabase.match(dictionaryId, answer);
  }

  // Opt-in vocabulary classification. Legacy battles keep their original judge.
  function classifyAnswer(monster, answer) {
    var settings = monster && monster.battle && monster.battle.answerClassification;
    if (!settings) return null;
    var text = String(answer || "").toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[.!?,。！？]/g, "")
      .replace(/\s+/g, " ").trim()
      .replace(/^(?:its|it is|this is|that is)\s+/, "")
      .replace(/^(?:a|an|the)\s+/, "");
    function exactMatch(dictionaryId) {
      var dictionary = WordDictionaryDatabase.get(dictionaryId);
      if (!dictionary) return null;
      for (var i = 0; i < dictionary.entries.length; i += 1) {
        var entry = dictionary.entries[i];
        if (entry.aliases.indexOf(text) !== -1) return entry.canonical;
      }
      return null;
    }
    var canonical = exactMatch(monster.battle.dictionaryId);
    if (canonical) return { verdict: "ACCEPT", canonical: canonical };
    if (exactMatch(settings.categoryOutDictionaryId)) return { verdict: "CATEGORY_OUT", canonical: null };
    return { verdict: "UNKNOWN", canonical: null };
  }

  window.QuestChimeraBattleData = {
    getMonster: getMonster,
    getHint: getHint,
    canonicalAnswer: canonicalAnswer,
    classifyAnswer: classifyAnswer
  };
})();

// The certified controller owns listening, recognized-text feedback and hints.
export function createMonsterBattle({vocabulary, target, goal, hints, api, recognize, cancelSpeech}) {
  const words = new Set(vocabulary.map(api.normalize));
  if (!Number.isInteger(target) || target < 1 || target > words.size || hints.length !== 3) {
    throw Error('Invalid monster battle definition');
  }
  const correct = new Set();
  let outcome = null;
  let pico = makePrompt();

  function makePrompt() {
    const rule = {accept:[...words].filter(word => !correct.has(word))};
    return api.createCommunication({goalJa:goal, hints, rule}, {
      recognize, cancelSpeech,
      judge: (currentRule, text) => api.judge(currentRule, api.normalize(text)),
    });
  }

  function view() {
    const prompt = pico.view();
    // Vocabulary keeps support and rescue available while recognition is pending.
    const actions = prompt.state === 'LISTENING'
      ? prompt.actions.filter(action => action !== 'stop')
      : prompt.actions;
    return {...prompt, actions, count:correct.size, target, outcome};
  }

  return {
    view,
    support() {
      pico.stopListening();
      pico.support();
      return view();
    },
    stop: () => pico.stopListening(),
    rescue() {
      if (!outcome) {
        outcome = 'rescued';
        pico.cancel();
      }
    },
    async speak() {
      if (outcome) return {type:'stale'};
      const current = pico;
      const result = await current.speak();
      if (outcome || current !== pico) return {type:'stale'};
      if (result.type === 'accepted') {
        correct.add(api.normalize(result.recognizedText));
        if (correct.size === target) outcome = 'cleared';
        else pico = makePrompt();
      }
      return result;
    },
  };
}

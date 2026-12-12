const KEY = 'quest.mistfang.v4.progress';
const LIMIT = 3;
const empty = () => ({intro: 0, words: [], ending: 0});

export function createSession({storage, locks, allowed, introLength, endingLength}) {
  function read() {
    const raw = storage.getItem(KEY);
    if (raw === null) return empty();
    const state = JSON.parse(raw);
    const {intro, words, ending} = state;
    if (!Number.isInteger(intro) || intro < 0 || intro > introLength ||
        !Array.isArray(words) || words.length > LIMIT || new Set(words).size !== words.length ||
        !words.every(word => allowed.has(word)) ||
        !Number.isInteger(ending) || ending < 0 || ending >= endingLength ||
        (words.length && intro !== introLength) || (ending && words.length !== LIMIT)) {
      throw new Error('保存データを読み取れませんでした。');
    }
    return state;
  }

  async function update(change) {
    if (!locks) throw new Error('保存にはHTTPS接続のChromeが必要です。');
    return locks.request(KEY, () => {
      const state = read();
      const before = JSON.stringify(state);
      const outcome = change(state);
      const after = JSON.stringify(state);
      if (after !== before) storage.setItem(KEY, after);
      return outcome;
    });
  }

  return {
    read,
    watch(listener) {
      window.addEventListener('storage', event => {
        if (event.key === KEY) listener();
      });
    },
    restart() {
      return update(state => {
        state.intro = 0;
        state.words = [];
        state.ending = 0;
      });
    },
    nextIntro(expected) {
      return update(state => {
        if (state.intro === expected && state.intro < introLength) state.intro++;
      });
    },
    answer(word) {
      return update(state => {
        if (state.intro !== introLength || state.words.length === LIMIT) return '';
        if (!word) return '聞き取れませんでした。';
        if (!allowed.has(word)) return '天気を表す英単語を言ってみよう。';
        if (state.words.includes(word)) return '別の天気の単語を言ってみよう。';
        state.words.push(word);
        return '正解！';
      });
    },
    nextEnding(expected) {
      return update(state => {
        if (state.words.length === LIMIT && state.ending === expected && state.ending < endingLength - 1) {
          state.ending++;
        }
      });
    },
  };
}
